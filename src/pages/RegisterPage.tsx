import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { NewPasswordField } from '../components/NewPasswordField'
import { SectionDivider } from '../components/SectionDivider'

const fieldClass = 'mt-2 w-full rounded-md border border-card-line bg-night px-3.5 py-3 text-ivory placeholder:text-muted/75'

export function RegisterPage() {
  const [pending, setPending] = useState<'send' | 'verify' | 'resend' | 'register' | null>(null)
  const submitting = pending !== null
  const [message, setMessage] = useState('')
  const [passwordError, setPasswordError] = useState(false)
  const [verification, setVerification] = useState<{ id: string; email: string; verified: boolean } | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const codeRef = useRef<HTMLInputElement>(null)
  const registerButtonRef = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialogOpen && dialog && !dialog.open) {
      dialog.showModal()
      codeRef.current?.focus()
    }
  }, [dialogOpen])

  function openVerification() {
    setMessage('')
    setDialogOpen(true)
  }

  function closeVerification() {
    setMessage('')
    setDialogOpen(false)
  }

  useEffect(() => {
    if (verification?.verified && !dialogOpen && !submitting) registerButtonRef.current?.focus()
  }, [dialogOpen, submitting, verification?.verified])

  async function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (verification?.verified) {
      await createAccount(verification.id)
      return
    }
    if (verification) {
      openVerification()
      return
    }

    const form = event.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    setMessage('')
    if (fields.password !== fields.confirmPassword) {
      setPasswordError(true)
      form.querySelector<HTMLInputElement>('#register-confirm-password')?.focus()
      return
    }

    setPasswordError(false)
    setPending('send')

    try {
      const response = await fetch('/api/register/code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      })

      const result = await response.json()
      if (response.status === 202 && typeof result.verificationId === 'string') {
        setVerification({ id: result.verificationId, email: String(fields.email).trim(), verified: false })
        openVerification()
        return
      }
      if (response.status === 409) setMessage('An account already uses that email. Log in or use a different email.')
      else if (response.status === 400) setMessage('Enter your first and last names, a valid email, a password of at least 15 characters, and an account type.')
      else if (response.status === 429) setMessage('Wait a minute before requesting another code.')
      else if (result.status === 'mail_unavailable') setMessage('Email delivery is unavailable. Try again shortly.')
      else setMessage('Registration is unavailable. Try again shortly.')
    } catch {
      setMessage('Registration is unavailable. Try again shortly.')
    } finally {
      setPending(null)
    }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!verification) return

    const code = new FormData(event.currentTarget).get('code')
    setMessage('')
    setPending('verify')
    try {
      const response = await fetch('/api/register/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verificationId: verification.id, code }),
      })
      const result = await response.json()
      if (response.status === 200 && result.status === 'verified') {
        setVerification({ ...verification, verified: true })
        dialogRef.current?.close()
        return
      }
      if (response.status === 400) setMessage('That code is incorrect. Check the email and try again.')
      else if (response.status === 410) setMessage('That code has expired or has too many incorrect attempts. Select Resend code to request a fresh one.')
      else if (response.status === 409) setMessage('An account already uses that email. Return to log in.')
      else setMessage('Verification is unavailable. Try again shortly.')
    } catch {
      setMessage('Verification is unavailable. Try again shortly.')
    } finally {
      setPending(null)
    }
  }

  async function resendCode() {
    if (!verification || verification.verified || submitting) return

    setMessage('')
    setPending('resend')
    try {
      const response = await fetch('/api/register/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verificationId: verification.id }),
      })
      if (response.status === 202) {
        if (codeRef.current) {
          codeRef.current.value = ''
          codeRef.current.focus()
        }
        setMessage('A new code was sent. Use the code from the latest email.')
      } else if (response.status === 429) {
        setMessage('Wait at least one minute after the last email before requesting another code.')
      } else if (response.status === 410) {
        setMessage('This verification request expired. Go back and request a new code.')
      } else {
        setMessage('Could not resend the code. Try again shortly.')
      }
    } catch {
      setMessage('Could not resend the code. Try again shortly.')
    } finally {
      setPending(null)
    }
  }

  async function createAccount(verificationId: string) {
    setMessage('')
    setPending('register')

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verificationId }),
      })
      if (response.status === 201 && (await response.json()).status === 'registered') {
        await navigate('/', { replace: true, state: { registered: true } })
        return
      }
      if (response.status === 403 || response.status === 410) {
        setVerification(null)
        setMessage('Email verification has expired. Request a new code to continue.')
      } else if (response.status === 409) {
        setVerification(null)
        setMessage('An account already uses that email. Return to log in.')
      } else {
        setMessage('Registration is unavailable. Try again shortly.')
      }
    } catch {
      setMessage('Registration is unavailable. Try again shortly.')
    } finally {
      setPending(null)
    }
  }

  const actionLabel = verification?.verified ? 'Register' : verification ? 'Enter verification code' : 'Send verification code'
  const busyLabel = verification?.verified ? 'Registering…' : 'Sending code…'

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 items-center px-5 py-10 sm:px-8 sm:py-16">
      <title>Register | The DM’s Grimoire</title>
      <section aria-labelledby="register-title" className="w-full rounded-xl border border-card-line bg-night/95 px-6 py-8 shadow-2xl sm:px-10 sm:py-10">
        <div className="text-center">
          <SectionDivider />
          <h1 id="register-title" className="mt-4 font-display text-5xl leading-none font-semibold sm:text-6xl">Create an account</h1>
        </div>

        <form className="mt-8 space-y-5" onSubmit={submitRegistration}>
          <fieldset className="space-y-5" disabled={submitting || Boolean(verification)}>
            <div>
              <label className="text-sm font-medium" htmlFor="register-type">Account type</label>
              <select className={fieldClass} id="register-type" name="userType" defaultValue="" required>
                <option value="" disabled>Select an account type</option>
                <option value="player">Player</option>
                <option value="dm">DM</option>
              </select>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium" htmlFor="register-first-name">First name</label>
                <input className={fieldClass} id="register-first-name" name="firstName" autoComplete="given-name" maxLength={100} required />
              </div>
              <div>
                <label className="text-sm font-medium" htmlFor="register-last-name">Last name</label>
                <input className={fieldClass} id="register-last-name" name="lastName" autoComplete="family-name" maxLength={100} required />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium" htmlFor="register-email">Email address</label>
              <input className={fieldClass} id="register-email" name="email" type="email" autoComplete="username" maxLength={254} required />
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
          </fieldset>
          {verification?.verified && <p className="text-center text-sm text-gold-light" role="status">Email verified. Select Register to create your account.</p>}
          <button ref={registerButtonRef} className="min-h-11 w-full cursor-pointer rounded-md bg-gold-light px-4 py-2.5 text-sm font-bold text-night hover:bg-ivory disabled:cursor-wait disabled:opacity-65" type="submit" disabled={submitting}>
            {submitting ? busyLabel : actionLabel}
          </button>
        </form>
        {verification && (
          <button className="mx-auto mt-3 block min-h-10 cursor-pointer rounded-sm px-2 text-sm text-gold-light underline underline-offset-4 hover:text-ivory disabled:opacity-65"
            type="button" onClick={() => { setVerification(null); setMessage('') }} disabled={submitting}>
            Edit registration details or request a new code
          </button>
        )}
        {verification && dialogOpen && (
          <dialog ref={dialogRef} aria-labelledby="verification-title" aria-describedby="verification-instructions"
            className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl border border-card-line bg-night px-6 py-8 text-ivory shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
            onCancel={(event) => { if (submitting) event.preventDefault() }} onClose={closeVerification}>
            <div className="text-center">
              <SectionDivider />
              <h2 className="mt-4 font-display text-4xl leading-none font-semibold" id="verification-title">Verify your email</h2>
              <p className="mt-4 break-words text-sm text-muted" id="verification-instructions">Enter the six-digit code sent to {verification.email}.</p>
            </div>
            <form className="mt-6 space-y-5" onSubmit={verify}>
              <div>
                <label className="text-sm font-medium" htmlFor="register-code">Verification code</label>
                <input ref={codeRef} className={fieldClass} id="register-code" name="code" type="text" inputMode="numeric"
                  autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
              </div>
              <button className="min-h-11 w-full cursor-pointer rounded-md bg-gold-light px-4 py-2.5 text-sm font-bold text-night hover:bg-ivory disabled:cursor-wait disabled:opacity-65"
                type="submit" disabled={submitting}>
                {pending === 'verify' ? 'Verifying…' : 'Verify code'}
              </button>
              <button className="mx-auto block min-h-10 cursor-pointer rounded-sm px-2 text-sm font-semibold text-gold-light underline underline-offset-4 hover:text-ivory disabled:opacity-65"
                type="button" disabled={submitting} onClick={resendCode}>
                {pending === 'resend' ? 'Resending…' : 'Resend code'}
              </button>
              <button className="mx-auto block min-h-10 cursor-pointer rounded-sm px-2 text-sm text-gold-light underline underline-offset-4 hover:text-ivory disabled:opacity-65"
                type="button" disabled={submitting} onClick={() => dialogRef.current?.close()}>
                Back to registration details
              </button>
            </form>
            <p className="mt-2 text-center text-sm text-gold-light empty:mt-0" role="status">{message}</p>
          </dialog>
        )}
        {!dialogOpen && <p className="mt-2 text-center text-sm text-gold-light empty:mt-0" role="status">{message}</p>}
        <Link className="mt-4 flex min-h-11 items-center justify-center text-sm text-gold-light underline underline-offset-4 hover:text-ivory" to="/">
          Back to log in
        </Link>
      </section>
    </div>
  )
}
