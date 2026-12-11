import { LogIn, LogOut } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import background from '../assets/images/background.jpg'
import { BrandMark } from '../components/BrandMark'
import { readSessionProfile } from '../types/session'
import type { SessionProfile } from '../types/session'

interface Session {
  status: 'checking' | 'signed-in' | 'signed-out' | 'unavailable'
  profile?: SessionProfile
}

export interface SessionContext extends Session {
  onSignedIn: (profile: SessionProfile) => void
}

export function AppLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [session, setSession] = useState<Session>({ status: 'checking' })
  const { status } = session
  const [signingOut, setSigningOut] = useState(false)
  const [message, setMessage] = useState('')
  const previousPath = useRef(pathname)
  const main = useRef<HTMLElement>(null)

  useEffect(() => {
    if (previousPath.current === pathname) return

    previousPath.current = pathname
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  useEffect(() => {
    const controller = new AbortController()
    function finishCheck(result: Session) {
      if (!controller.signal.aborted) {
        setSession((current) => current.status === 'checking' ? result : current)
      }
    }
    async function checkSession() {
      try {
        const response = await fetch('/api/session', { signal: controller.signal })
        if (response.status === 401) {
          finishCheck({ status: 'signed-out' })
          return
        }
        if (response.ok) {
          const result = await response.json()
          if (result.authenticated === true) {
            finishCheck({ status: 'signed-in', profile: readSessionProfile(result) })
            return
          }
        }
        finishCheck({ status: 'unavailable' })
      } catch {
        finishCheck({ status: 'unavailable' })
      }
    }
    void checkSession()
    return () => controller.abort()
  }, [])

  async function signOut() {
    setSigningOut(true)
    setMessage('')
    try {
      const response = await fetch('/api/logout', { method: 'POST' })
      if (!response.ok || (await response.json()).authenticated !== false) throw new Error()
      setSession({ status: 'signed-out' })
      await navigate('/', { replace: true })
    } catch {
      setMessage('Sign-out is unavailable. Try again shortly.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <div className="scene pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <img className="scene__image absolute h-full w-full object-cover" src={background} alt="" fetchPriority="high" />
        <div className="scene__overlay absolute inset-0" />
      </div>

      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="border-b border-gold/16 bg-night/70">
        <div className="mx-auto flex h-17 max-w-[91rem] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-10 lg:h-18">
          <Link className="flex items-center gap-3 text-ivory" to="/">
            <BrandMark />
            <span className="font-display text-xl leading-none font-bold sm:text-2xl">Tales at the Table</span>
          </Link>
          <nav className="flex shrink-0 items-center gap-1 sm:gap-2" aria-label="Main navigation">
            {status === 'signed-in' ? (
              <button className="dashboard-nav dashboard-nav--accented flex min-h-10 cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-xs font-medium sm:px-3.5 sm:text-sm"
                type="button" disabled={signingOut} onClick={signOut}>
                <LogOut size={15} strokeWidth={1.65} aria-hidden="true" />
                {signingOut ? 'Logging out…' : 'Log out'}
              </button>
            ) : pathname !== '/' ? (
              <NavLink className="dashboard-nav flex min-h-10 items-center gap-2 rounded-md px-2 py-2 text-xs font-medium sm:px-3.5 sm:text-sm" to="/" end>
                <LogIn className="hidden sm:block" size={15} strokeWidth={1.65} aria-hidden="true" />
                Log in
              </NavLink>
            ) : null}
          </nav>
        </div>
      </header>

      <main className="flex flex-1 flex-col" id="main-content" ref={main} tabIndex={-1}>
        {message && <p className="px-5 pt-4 text-center text-sm text-muted" role="status">{message}</p>}
        <Outlet context={{ ...session, onSignedIn: (profile) => setSession({ status: 'signed-in', profile }) } satisfies SessionContext} />
      </main>

      <footer className="border-t border-gold/14 bg-night/45 px-5 py-5 text-center">
        <p className="text-[0.625rem] leading-relaxed font-medium tracking-[0.22em] text-muted uppercase sm:text-[0.6875rem]">
          Dungeons &amp; Dragons <span className="mx-1 text-gold" aria-hidden="true">·</span> Fifth Edition
        </p>
      </footer>
    </div>
  )
}
