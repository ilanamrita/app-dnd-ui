import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { SectionDivider } from '../components/SectionDivider'

const fieldClass = 'mt-2 w-full rounded-md border border-card-line bg-black/30 px-3.5 py-3 text-ivory placeholder:text-muted/75'

export function LoginPage() {
  const [revealPassword, setRevealPassword] = useState(false)
  const [message, setMessage] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('Sign-in is currently unavailable. You can still open the dashboard.')
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 items-center px-5 py-10 sm:px-8 sm:py-16">
      <title>Log in | The DM’s Grimoire</title>
      <section aria-labelledby="login-title" className="w-full rounded-xl border border-card-line bg-night/95 px-6 py-8 shadow-2xl sm:px-10 sm:py-10">
        <div className="text-center">
          <SectionDivider />
          <h1 id="login-title" className="mt-4 font-display text-5xl leading-none font-semibold sm:text-6xl">Log in</h1>
          <p className="mt-3 text-sm text-muted">Sign in to The DM’s Grimoire.</p>
        </div>

        <form className="mt-8 space-y-5" aria-describedby="login-preview" onSubmit={handleSubmit}>
          <div>
            <label className="text-sm font-medium" htmlFor="login-email">Email address</label>
            <input className={fieldClass} id="login-email" type="email" autoComplete="username" placeholder="you@example.com" required />
          </div>
          <div>
            <label className="text-sm font-medium" htmlFor="login-password">Password</label>
            <div className="relative">
              <input className={fieldClass + ' pr-20'} id="login-password" type={revealPassword ? 'text' : 'password'} autoComplete="current-password" required />
              <button className="absolute right-1 bottom-1 grid min-h-10 min-w-14 cursor-pointer place-items-center rounded-sm text-sm font-medium text-gold-light hover:text-ivory"
                type="button" aria-controls="login-password" onClick={() => setRevealPassword(!revealPassword)}>
                {revealPassword ? 'Hide' : 'Show'}
                <span className="sr-only"> password</span>
              </button>
            </div>
          </div>
          <button className="min-h-11 w-full cursor-pointer rounded-md bg-gold-light px-4 py-2.5 text-sm font-bold text-night hover:bg-ivory" type="submit">
            Log in
          </button>
        </form>
        <p id="login-preview" className="mt-5 text-center text-sm text-muted">Preview only. Use sample credentials.</p>
        <p className="mt-2 text-center text-sm text-gold-light empty:mt-0" role="status">{message}</p>
        <Link className="mx-auto mt-3 flex min-h-11 w-fit items-center rounded-sm px-2 text-sm font-medium text-gold-light underline underline-offset-4 hover:text-ivory" to="/dashboard">
          Continue to dashboard
        </Link>
      </section>
    </div>
  )
}
