import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'

const lifetime = 10 * 60 * 1000
const cooldown = 60 * 1000
const maxAttempts = 5

export function createRegistrationCodes(accounts, sendCode) {
  const challenges = new Map()
  const recentSends = new Map()
  const secret = randomBytes(32)

  function digest(id, code) {
    return createHmac('sha256', secret).update(id).update(code).digest()
  }

  async function start(account) {
    if (!sendCode) return { status: 'mail_unavailable', code: 503 }

    const now = Date.now()
    for (const [id, challenge] of challenges) {
      if (challenge.expires <= now && !challenge.verifying) challenges.delete(id)
    }
    for (const [email, sent] of recentSends) {
      if (sent <= now - cooldown) recentSends.delete(email)
    }

    const key = account.email.toLowerCase()
    if (recentSends.has(key) || recentSends.size >= 10 || challenges.size >= 60) {
      return { status: 'try_again', code: 429 }
    }

    const id = randomBytes(32).toString('hex')
    const code = randomInt(0, 1000000).toString().padStart(6, '0')
    recentSends.set(key, now)
    try {
      await sendCode(account.email, code)
    } catch {
      return { status: 'mail_unavailable', code: 503 }
    }

    for (const [oldId, old] of challenges) {
      if (old.account.email.toLowerCase() === key && !old.verifying) challenges.delete(oldId)
    }

    challenges.set(id, { account, digest: digest(id, code), expires: Date.now() + lifetime, attempts: 0 })
    return { status: 'verification_required', code: 202, verificationId: id }
  }

  async function verify(id, code) {
    const challenge = challenges.get(id)
    if (!challenge || challenge.expires <= Date.now() || challenge.attempts >= maxAttempts) {
      return { status: 'code_expired', code: 410 }
    }
    if (challenge.verifying) return { status: 'try_again', code: 429 }

    if (!timingSafeEqual(digest(id, code), challenge.digest)) {
      challenge.attempts++
      if (challenge.attempts >= maxAttempts) {
        challenges.delete(id)
        return { status: 'code_expired', code: 410 }
      }
      return { status: 'invalid_code', code: 400 }
    }

    challenge.verifying = true
    try {
      await accounts.insertOne({ ...challenge.account, email_verified_at: new Date() })
      challenges.delete(id)
      return { status: 'registered', code: 201 }
    } catch (error) {
      if (error.code === 11000) {
        challenges.delete(id)
        return { status: 'email_exists', code: 409 }
      }
      return { status: 'unavailable', code: 503 }
    } finally {
      challenge.verifying = false
    }
  }

  return { start, verify }
}
