import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const derive = promisify(scrypt)
const hashPattern = /^scrypt:([a-f0-9]{32}):([a-f0-9]{128})$/i
const sessionLifetime = 8 * 60 * 60
const cookieName = 'grimoire_session'
const cookieOptions = 'Path=/; HttpOnly; SameSite=Strict'

export function createAuth(accounts) {
  const sessions = new Map()
  const dummySalt = randomBytes(16)
  const dummyHash = randomBytes(64)
  let pending = 0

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

    if (method !== 'POST' || url !== '/api/login') {
      return send(response, 404, { status: 'not_found' })
    }

    if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
      return send(response, 415, { status: 'unsupported_media_type' })
    }

    const credentials = await readCredentials(request)
    if (!credentials) return send(response, 400, { status: 'invalid_request' })
    if (pending >= 2) return send(response, 429, { status: 'try_again' })

    pending++
    try {
      const account = await accounts.findOne({ email: credentials.email }, { projection: { password: 1 } })
      const match = typeof account?.password === 'string' && hashPattern.exec(account.password)
      const salt = match ? Buffer.from(match[1], 'hex') : dummySalt
      const expected = match ? Buffer.from(match[2], 'hex') : dummyHash
      const actual = await derive(credentials.password, salt, 64, {
        N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024,
      })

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

async function readCredentials(request) {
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
    const { email, password } = JSON.parse(Buffer.concat(chunks).toString())
    if (typeof email !== 'string' || typeof password !== 'string') return null
    const address = email.trim()
    if (!address || address.length > 254 || !password || Buffer.byteLength(password) > 1024) return null
    return { email: address, password }
  } catch {
    return null
  }
}
