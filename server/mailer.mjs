import nodemailer from 'nodemailer'

export function createRegistrationMailer(env) {
  if (!env.SMTP_HOST || !env.SMTP_FROM) return null

  const port = Number(env.SMTP_PORT || 587)
  const secure = port === 465
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure,
    requireTLS: !secure && !['localhost', '127.0.0.1', '::1'].includes(env.SMTP_HOST),
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  })

  return async function sendCode(email, code) {
    await transport.sendMail({
      from: env.SMTP_FROM,
      to: { address: email, name: '' },
      subject: 'Verify your email for The DM’s Grimoire',
      text: 'Your verification code is ' + code + '. It expires in 10 minutes. If you did not request this code, you can ignore this message.',
    })
  }
}
