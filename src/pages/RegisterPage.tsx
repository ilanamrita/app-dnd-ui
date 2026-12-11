import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { NewPasswordField } from '../components/NewPasswordField'
import { SectionDivider } from '../components/SectionDivider'

const fieldClass = 'mt-2 w-full rounded-md border border-card-line bg-night px-3.5 py-3 text-ivory placeholder:text-muted/75'

export function RegisterPage() {
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [emailError, setEmailError] = useState(false)
  const [passwordError, setPasswordError] = useState(false)
  const navigate = useNavigate()

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    setMessage('')
    if (String(fields.email).trim().toLowerCase() !== String(fields.confirmEmail).trim().toLowerCase()) {
      setEmailError(true)
      form.querySelector<HTMLInputElement>('#register-confirm-email')?.focus()
      return
    }

    setEmailError(false)
    if (fields.password !== fields.confirmPassword) {
      setPasswordError(true)
      form.querySelector<HTMLInputElement>('#register-confirm-password')?.focus()
      return
    }

    setPasswordError(false)
    setSubmitting(true)

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      })

      if (response.status === 201 && (await response.json()).status === 'registered') {
        await navigate('/', { replace: true, state: { registered: true } })
        return
      }
      if (response.status === 409) setMessage('An account already uses that email. Log in or use a different email.')
      else if (response.status === 400) setMessage('Enter a valid email, a password of at least 15 characters, and an account type.')
      else if (response.status === 429) setMessage('Please wait a moment and try again.')
      else setMessage('Registration is unavailable. Try again shortly.')
    } catch {
      setMessage('Registration is unavailable. Try again shortly.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 items-center px-5 py-10 sm:px-8 sm:py-16">
      <title>Register | The DM’s Grimoire</title>
      <section aria-labelledby="register-title" className="w-full rounded-xl border border-card-line bg-night/95 px-6 py-8 shadow-2xl sm:px-10 sm:py-10">
        <div className="text-center">
          <SectionDivider />
          <h1 id="register-title" className="mt-4 font-display text-5xl leading-none font-semibold sm:text-6xl">Create an account</h1>
        </div>

        <form className="mt-8 space-y-5" onSubmit={register}>
          <div>
            <label className="text-sm font-medium" htmlFor="register-email">Email address</label>
            <input className={fieldClass} id="register-email" name="email" type="email" autoComplete="username" maxLength={254} onChange={() => setEmailError(false)} required />
          </div>
          <div>
            <label className="text-sm font-medium" htmlFor="register-confirm-email">Confirm email</label>
            <input className={fieldClass} id="register-confirm-email" name="confirmEmail" type="email" autoComplete="off" maxLength={254} aria-invalid={emailError || undefined} aria-describedby={emailError ? 'register-email-error' : undefined} onChange={() => setEmailError(false)} required />
            {emailError && <p id="register-email-error" className="mt-2 text-sm text-gold-light" role="alert">Email addresses must match.</p>}
          </div>
          <div>
            <NewPasswordField id="register-password" name="password" label="Password" fieldClass={fieldClass}
              description="register-password-hint" onChange={() => setPasswordError(false)} />
            <p className="mt-2 text-sm text-muted" id="register-password-hint">Use at least 15 characters.</p>
          </div>
          <div>
            <NewPasswordField id="register-confirm-password" name="confirmPassword" label="Confirm password" fieldClass={fieldClass}
              description={passwordError ? 'register-password-error' : undefined} invalid={passwordError} onChange={() => setPasswordError(false)} />
            {passwordError && <p id="register-password-error" className="mt-2 text-sm text-gold-light" role="alert">Passwords must match.</p>}
          </div>
          <div>
            <label className="text-sm font-medium" htmlFor="register-type">Account type</label>
            <select className={fieldClass} id="register-type" name="userType" defaultValue="" required>
              <option value="" disabled>Select an account type</option>
              <option value="player">Player</option>
              <option value="dm">DM</option>
            </select>
          </div>
          <button className="min-h-11 w-full cursor-pointer rounded-md bg-gold-light px-4 py-2.5 text-sm font-bold text-night hover:bg-ivory disabled:cursor-wait disabled:opacity-65" type="submit" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <p className="mt-2 text-center text-sm text-gold-light empty:mt-0" role="status">{message}</p>
        <Link className="mt-4 flex min-h-11 items-center justify-center text-sm text-gold-light underline underline-offset-4 hover:text-ivory" to="/">
          Back to log in
        </Link>
      </section>
    </div>
  )
}
