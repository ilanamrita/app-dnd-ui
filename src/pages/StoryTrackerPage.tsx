import { ArrowLeft, BookOpen } from 'lucide-react'
import { Link, Navigate, useOutletContext, useSearchParams } from 'react-router'
import storyImage from '../assets/images/story-tracker.jpg'
import { CampaignHistory } from '../features/encounters/CampaignHistory'
import { CampaignPicker } from '../features/encounters/CampaignPicker'
import { combatButton } from '../features/encounters/combatStyles'
import type { SessionContext } from '../layouts/AppLayout'

export function StoryTrackerPage() {
  const { profile } = useOutletContext<SessionContext>()
  const [searchParams, setSearchParams] = useSearchParams()
  const campaignId = searchParams.get('campaign')
  if (profile?.userType !== 'dm') return <Navigate to="/dashboard" replace />

  return (
    <div className="mx-auto w-full max-w-[70rem] px-4 py-7 sm:px-10 sm:py-10">
      <title>Story Tracker | Tales at the Table</title>
      <Link className={combatButton} to="/dashboard"><ArrowLeft size={16} aria-hidden="true" />Back to dashboard</Link>
      <section className="relative isolate mt-5 overflow-hidden rounded-xl border border-card-line bg-night p-5 text-center sm:p-8">
        <img src={storyImage} alt="" className="absolute inset-0 -z-20 size-full object-cover opacity-30" />
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-night/20 to-night" aria-hidden="true" />
        <BookOpen className="mx-auto text-gold-light" size={30} aria-hidden="true" />
        <h1 className="mt-2 font-display text-5xl font-semibold sm:text-7xl">Story Tracker</h1>
        {!campaignId && <CampaignPicker buttonLabel="View story" onSelect={(id) => setSearchParams({ campaign: id })} />}
      </section>
      {campaignId && (
        <div className="mt-5 rounded-xl border border-card-line bg-night/90 px-4 pb-5 sm:px-8">
          <CampaignHistory key={campaignId} campaignId={campaignId} backTo="/story-tracker" />
        </div>
      )}
    </div>
  )
}
