import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router'
import { SectionDivider } from '../components/SectionDivider'
import type { SessionContext } from '../layouts/AppLayout'
import { readSessionProfile } from '../types/session'

const fieldClass = 'mt-2 w-full rounded-md border border-card-line bg-black/30 px-3.5 py-3 text-ivory placeholder:text-muted/75'

export function LoginPage() {
  const [revealPassword, setRevealPassword] = useState(false)
  const [message, setMessage] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()
  const { state } = useLocation()
  const { onSignedIn } = useOutletContext<SessionContext>()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setMessage('')
    setSubmitting(true)

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: data.get('email'), password: data.get('password') }),
      })
      if (response.ok) {
        const result = await response.json()
        if (result.authenticated === true) {
          onSignedIn(readSessionProfile(result))
          await navigate('/dashboard', { replace: true })
          return
        }
      }
      if (response.status === 401) setMessage('Email or password is incorrect.')
      else if (response.status === 429) setMessage('Please wait a moment and try again.')
      else setMessage('Sign-in is unavailable. Try again shortly.')
    } catch {
      setMessage('Sign-in is unavailable. Try again shortly.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 items-center px-5 py-10 sm:px-8 sm:py-16">
      <title>Log in | Tales at the Table</title>
      <section aria-labelledby="login-title" className="w-full rounded-xl border border-card-line bg-night/95 px-6 py-8 shadow-2xl sm:px-10 sm:py-10">
        <div className="text-center">
          <SectionDivider />
          <h1 id="login-title" className="mt-4 font-display text-5xl leading-none font-semibold sm:text-6xl">Log in</h1>
          <p className="mt-3 text-sm text-muted">Sign in to Tales at the Table.</p>
        </div>

        {state?.registered === true && (
          <p className="mt-4 text-center text-sm text-gold-light" role="status">Account created. You can log in now.</p>
        )}
        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="text-sm font-medium" htmlFor="login-email">Email address</label>
            <input className={fieldClass} id="login-email" name="email" type="email" maxLength={254} autoComplete="username" placeholder="you@example.com" required />
          </div>
          <div>
            <label className="text-sm font-medium" htmlFor="login-password">Password</label>
            <div className="relative">
              <input className={fieldClass + ' pr-20'} id="login-password" name="password" maxLength={1024} type={revealPassword ? 'text' : 'password'} autoComplete="current-password" required />
              <button className="absolute right-1 bottom-1 grid min-h-10 min-w-14 cursor-pointer place-items-center rounded-sm text-sm font-medium text-gold-light hover:text-ivory"
                type="button" aria-controls="login-password" onClick={() => setRevealPassword(!revealPassword)}>
                {revealPassword ? 'Hide' : 'Show'}
                <span className="sr-only"> password</span>
              </button>
            </div>
            <Link className="mt-2 ml-auto block w-fit rounded-sm text-sm text-gold-light underline underline-offset-4 hover:text-ivory" to="/forgot-password">
              Forgot password?
            </Link>
          </div>
          <button className="min-h-11 w-full cursor-pointer rounded-md bg-gold-light px-4 py-2.5 text-sm font-bold text-night hover:bg-ivory" type="submit" disabled={submitting}>
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        <p className="mt-2 text-center text-sm text-gold-light empty:mt-0" role="status">{message}</p>
        <Link className="back-link mt-4 flex min-h-11 w-full items-center justify-center rounded-md px-4 py-2.5 text-sm font-medium" to="/register">
          Register
        </Link>
      </section>
    </div>
  )
}
