import { Link, Navigate, Outlet, useOutletContext } from 'react-router'
import type { SessionContext } from './AppLayout'

export function SessionGate() {
  const session = useOutletContext<SessionContext>()
  const { status } = session

  if (status === 'signed-out') return <Navigate to="/" replace />
  if (status === 'checking') return <p className="p-8 text-center text-muted" role="status">Checking session…</p>
  if (status === 'unavailable') {
    return (
      <p className="p-8 text-center text-muted">
        Session check is unavailable. <Link className="text-gold-light underline" to="/">Return to login</Link>
      </p>
    )
  }

  return <Outlet context={session} />
}
