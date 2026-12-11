import { ArrowLeft } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link, Navigate, useOutletContext } from 'react-router'
import { SectionDivider } from '../components/SectionDivider'
import type { SessionContext } from '../layouts/AppLayout'
import type { UserType } from '../types/session'

interface SectionPageProps {
  title: string
  image?: string
  icon?: LucideIcon
  userType?: UserType
}

export function SectionPage({ title, image, icon: Icon, userType }: SectionPageProps) {
  const { profile } = useOutletContext<SessionContext>()
  if (userType && userType !== (profile?.userType ?? 'player')) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="mx-auto w-full max-w-[76rem] px-6 py-9 sm:px-10 sm:py-12">
      <title>{`${title} | Tales at the Table`}</title>
      <Link className="back-link mb-6 inline-flex min-h-10 items-center gap-2 rounded-md px-3 py-2 text-sm font-medium" to="/dashboard">
        <ArrowLeft size={16} strokeWidth={1.65} aria-hidden="true" />
        Back to dashboard
      </Link>
      <div className="section-hero relative isolate overflow-hidden rounded-xl border border-card-line bg-night px-5 py-22 text-center shadow-2xl sm:py-32">
        {image && <img className="absolute inset-0 -z-20 size-full object-cover opacity-40" src={image} alt="" />}
        <div className="section-hero__shade pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
        <div className="mb-4 flex justify-center text-gold-light" aria-hidden="true">
          {Icon ? <Icon size={32} strokeWidth={1.35} /> : <SectionDivider />}
        </div>
        <h1 className="font-display text-[clamp(3rem,8vw,5.65rem)] leading-none font-semibold tracking-tight text-ivory">
          {title}
        </h1>
        <p className="mt-4 text-sm text-muted sm:text-base">
          {image ? 'This section is reserved for a future update.' : 'This address doesn’t match a campaign page.'}
        </p>
      </div>
    </div>
  )
}
