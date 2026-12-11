import { useEffect, useState } from 'react'
import { Link, Navigate, Outlet, useNavigate } from 'react-router'

export function SessionGate() {
  const [status, setStatus] = useState<'checking' | 'signed-in' | 'signed-out' | 'unavailable'>('checking')
  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    const controller = new AbortController()
    async function checkSession() {
      try {
        const response = await fetch('/api/session', { signal: controller.signal })
        if (response.status === 401) setStatus('signed-out')
        else if (response.ok && (await response.json()).authenticated === true) setStatus('signed-in')
        else setStatus('unavailable')
      } catch {
        if (!controller.signal.aborted) setStatus('unavailable')
      }
    }
    void checkSession()
    return () => controller.abort()
  }, [])

  async function signOut() {
    try {
      const response = await fetch('/api/logout', { method: 'POST' })
      if (!response.ok || (await response.json()).authenticated !== false) throw new Error()
      await navigate('/', { replace: true })
    } catch {
      setMessage('Sign-out is unavailable. Try again shortly.')
    }
  }

  if (status === 'signed-out') return <Navigate to="/sign-in" replace />
  if (status === 'checking') return <p className="p-8 text-center text-muted" role="status">Checking session…</p>
  if (status === 'unavailable') {
    return (
      <p className="p-8 text-center text-muted">
        Session check is unavailable. <Link className="text-gold-light underline" to="/sign-in">Return to sign-in</Link>
      </p>
    )
  }

  return (
    <>
      <div className="mx-auto flex w-full max-w-[76rem] items-center justify-end gap-3 px-6 pt-4 sm:px-10">
        <p className="text-sm text-muted" role="status">{message}</p>
        <button className="back-link cursor-pointer rounded-md px-3 py-2 text-sm" type="button" onClick={signOut}>Log out</button>
      </div>
      <Outlet />
    </>
  )
}
