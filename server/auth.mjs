import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { createRegistrationCodes } from './registration-codes.mjs'

const derive = promisify(scrypt)
const scryptOptions = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 }
const emailCollation = { locale: 'en', strength: 2 }
const accountTypes = new Set(['player', 'dm'])
const hashPattern = /^scrypt:([a-f0-9]{32}):([a-f0-9]{128})$/i
const sessionLifetime = 8 * 60 * 60
const cookieName = 'grimoire_session'
const cookieOptions = 'Path=/; HttpOnly; SameSite=Strict'

export function createAuth(accounts, sendCode) {
  const registration = createRegistrationCodes(accounts, sendCode)
  const sessions = new Map()
  const dummySalt = randomBytes(16)
  const dummyHash = randomBytes(64)
  let pending = 0
  let emailIndex

  function sessionId(request) {
    return request.headers.cookie?.match(/(?:^|;\s*)grimoire_session=([a-f0-9]{64})(?:;|$)/)?.[1]
  }

  function clearExpired() {
    const now = Date.now()
    for (const [id, expires] of sessions) {
      if (expires <= now) sessions.delete(id)
    }
  }

  return async function handleAuth(request, response, send) {
    const { method, url } = request
    if (method === 'GET' && url === '/api/session') {
      const active = (sessions.get(sessionId(request)) ?? 0) > Date.now()
      return send(response, active ? 200 : 401, { authenticated: active })
    }

    if (method === 'POST' && url === '/api/logout') {
      sessions.delete(sessionId(request))
      response.setHeader('Set-Cookie', cookieName + '=; ' + cookieOptions + '; Max-Age=0')
      return send(response, 200, { authenticated: false })
    }

    const registering = url === '/api/register'
    const verifying = url === '/api/register/verify'
    if (method !== 'POST' || (!registering && !verifying && url !== '/api/login')) {
      return send(response, 404, { status: 'not_found' })
    }

    if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
      return send(response, 415, { status: 'unsupported_media_type' })
    }

    const body = await readJson(request)
    if (verifying) {
      const { verificationId, code } = body ?? {}
      if (typeof verificationId !== 'string' || !/^[a-f0-9]{64}$/.test(verificationId) ||
        typeof code !== 'string' || !/^[0-9]{6}$/.test(code)) {
        return send(response, 400, { status: 'invalid_code' })
      }
      const { code: statusCode, status } = await registration.verify(verificationId, code)
      return send(response, statusCode, { status })
    }

    const credentials = readCredentials(body)
    if (!credentials) return send(response, 400, { status: 'invalid_request' })
    if (registering && (!credentials.firstName || credentials.firstName.length > 100 ||
      !credentials.lastName || credentials.lastName.length > 100 ||
      !accountTypes.has(credentials.userType) ||
      Array.from(credentials.password).length < 15 ||
      !/^[^\s@,;<>()[\]:"\\]+@[a-z0-9.-]+\.[a-z0-9-]+$/i.test(credentials.email))) {
      return send(response, 400, { status: 'invalid_registration' })
    }
    if (registering && !sendCode) return send(response, 503, { status: 'mail_unavailable' })
    if (registering && credentials.confirmPassword !== credentials.password) {
      return send(response, 400, { status: 'password_mismatch' })
    }
    if (pending >= 2) return send(response, 429, { status: 'try_again' })

    pending++
    try {
      if (registering) {
        emailIndex ??= accounts.createIndex({ email: 1 }, { unique: true, collation: emailCollation })
          .catch((error) => {
            emailIndex = undefined
            throw error
          })
        await emailIndex
        const existing = await accounts.findOne(
          { email: credentials.email },
          { projection: { _id: 1 }, collation: emailCollation },
        )
        if (existing) return send(response, 409, { status: 'email_exists' })

        const salt = randomBytes(16)
        const hash = await derive(credentials.password, salt, 64, scryptOptions)
        const { code, ...result } = await registration.start({
          first_name: credentials.firstName,
          last_name: credentials.lastName,
          email: credentials.email,
          password: 'scrypt:' + salt.toString('hex') + ':' + hash.toString('hex'),
          user_type: credentials.userType,
        })
        return send(response, code, result)
      }

      const account = await accounts.findOne(
        { email: credentials.email },
        { projection: { password: 1 }, collation: emailCollation },
      )
      const match = typeof account?.password === 'string' && hashPattern.exec(account.password)
      const salt = match ? Buffer.from(match[1], 'hex') : dummySalt
      const expected = match ? Buffer.from(match[2], 'hex') : dummyHash
      const actual = await derive(credentials.password, salt, 64, scryptOptions)

      if (!timingSafeEqual(actual, expected) || !match) {
        return send(response, 401, { status: 'invalid_credentials' })
      }

      clearExpired()
      sessions.delete(sessionId(request))
      const id = randomBytes(32).toString('hex')
      sessions.set(id, Date.now() + sessionLifetime * 1000)
      response.setHeader('Set-Cookie', cookieName + '=' + id + '; ' + cookieOptions + '; Max-Age=' + sessionLifetime)
      return send(response, 200, { authenticated: true })
    } catch {
      return send(response, 503, { status: 'unavailable' })
    } finally {
      pending--
    }
  }
}

async function readJson(request) {
  const chunks = []
  let size = 0
  try {
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      size += chunk.length
      if (size > 8192) {
        request.resume()
        return null
      }
      chunks.push(chunk)
    }
    return JSON.parse(Buffer.concat(chunks).toString())
  } catch {
    return null
  }
}

function readCredentials(body) {
  const { email, password, confirmPassword, userType, firstName, lastName } = body ?? {}
  if (typeof email !== 'string' || typeof password !== 'string') return null
  const address = email.trim()
  if (!address || address.length > 254 || !password || Buffer.byteLength(password) > 1024) return null
  return {
    email: address,
    password,
    confirmPassword,
    userType,
    firstName: typeof firstName === 'string' ? firstName.trim() : '',
    lastName: typeof lastName === 'string' ? lastName.trim() : '',
  }
}
