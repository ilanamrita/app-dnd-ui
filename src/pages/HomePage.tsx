import { useOutletContext } from 'react-router'
import { DashboardCard } from '../components/DashboardCard'
import { SectionDivider } from '../components/SectionDivider'
import { dashboardCards } from '../config/dashboard'
import type { SessionContext } from '../layouts/AppLayout'

export function HomePage() {
  const { profile } = useOutletContext<SessionContext>()
  const { firstName, userType = 'player' } = profile ?? {}
  const cards = dashboardCards.filter((card) => !card.userType || card.userType === userType)

  return (
    <div className="mx-auto w-full max-w-[76rem] px-6 pt-9 pb-10 sm:px-10 sm:pt-11 lg:pt-12 lg:pb-12">
      <title>Tales at the Table</title>
      <div className="mb-8 text-center sm:mb-9 lg:mb-10">
        <SectionDivider />
        <p className="mt-4 text-[0.625rem] font-semibold tracking-[0.3em] text-gold-light uppercase sm:text-[0.6875rem]">
          {userType === 'dm' ? 'Dungeon Master Dashboard' : 'Player Dashboard'}
        </p>
        <h1 className="mt-2 font-display text-[clamp(3rem,7vw,5.65rem)] leading-[0.98] font-semibold tracking-[-0.035em] text-ivory">
          Tales at the Table
        </h1>
        <p className="mt-4 [overflow-wrap:anywhere] font-display text-3xl font-semibold text-gold-light">
          {firstName ? `Welcome, ${firstName}!` : 'Welcome!'}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted sm:mt-4 sm:text-base">
          {userType === 'dm'
            ? 'Keep track of your party, prepare encounters, and plan your next session.'
            : 'Follow your character, revisit the campaign journal, and keep up with the timeline.'}
        </p>
      </div>

      <ul aria-label="Campaign sections" className="grid list-none grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {cards.map((card) => (
          <li key={card.route}>
            <DashboardCard {...card} />
          </li>
        ))}
      </ul>
    </div>
  )
}
