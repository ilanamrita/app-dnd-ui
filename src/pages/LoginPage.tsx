import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { SectionDivider } from '../components/SectionDivider'

export function LoginPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-5 py-12 text-center sm:px-8">
      <title>The DM’s Grimoire</title>
      <section aria-labelledby="welcome-title" className="w-full rounded-xl border border-card-line bg-night/90 px-6 py-14 shadow-2xl sm:px-10 sm:py-20">
        <SectionDivider />
        <h1 id="welcome-title" className="mt-5 font-display text-[clamp(3rem,8vw,5.5rem)] leading-none font-semibold tracking-tight">
          The DM’s Grimoire
        </h1>
        <p className="mt-4 text-sm text-muted sm:text-base">Your Dungeon Master workspace for parties, stories, and encounters.</p>
        <Link className="mt-8 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-gold-light px-6 py-2.5 text-sm font-bold text-night hover:bg-ivory"
          to="/sign-in">
          Sign in
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>
    </div>
  )
}
