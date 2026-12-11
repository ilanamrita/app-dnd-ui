import { LayoutGrid, LogIn } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import background from '../assets/images/background.jpg'
import { BrandMark } from '../components/BrandMark'

export function AppLayout() {
  const { pathname } = useLocation()
  const previousPath = useRef(pathname)
  const main = useRef<HTMLElement>(null)

  useEffect(() => {
    if (previousPath.current === pathname) return

    previousPath.current = pathname
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [pathname])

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
            <span className="font-display text-xl leading-none font-bold sm:text-2xl">The DM’s Grimoire</span>
          </Link>
          <nav className="flex shrink-0 items-center gap-1 sm:gap-2" aria-label="Main navigation">
            <NavLink className="dashboard-nav flex min-h-10 items-center gap-2 rounded-md px-2 py-2 text-xs font-medium sm:px-3.5 sm:text-sm" to="/dashboard" end>
              <LayoutGrid size={15} strokeWidth={1.65} aria-hidden="true" />
              Dashboard
            </NavLink>
            <NavLink className="dashboard-nav flex min-h-10 items-center gap-2 rounded-md px-2 py-2 text-xs font-medium sm:px-3.5 sm:text-sm" to="/sign-in" end>
              <LogIn className="hidden sm:block" size={15} strokeWidth={1.65} aria-hidden="true" />
              Sign in
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="flex flex-1 flex-col" id="main-content" ref={main} tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="border-t border-gold/14 bg-night/45 px-5 py-5 text-center">
        <p className="text-[0.625rem] leading-relaxed font-medium tracking-[0.22em] text-muted uppercase sm:text-[0.6875rem]">
          Dungeons &amp; Dragons <span className="mx-1 text-gold" aria-hidden="true">·</span> Fifth Edition
        </p>
      </footer>
    </div>
  )
}
