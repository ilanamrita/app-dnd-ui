import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import type { DashboardCardProps } from '../types/dashboard'

export function DashboardCard({ title, image, route, icon: Icon }: DashboardCardProps) {
  return (
    <Link
      className="dashboard-card relative isolate flex aspect-[16/10] items-end justify-center overflow-hidden rounded-lg border border-card-line bg-night text-white"
      to={route}
    >
      <img
        alt=""
        className="dashboard-card__image pointer-events-none absolute inset-0 -z-20 size-full object-cover opacity-50"
        src={image}
      />
      <span className="dashboard-card__shade pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
      <span
        className="dashboard-card__arrow absolute top-3.5 right-3.5 grid size-8 place-items-center rounded-full border border-gold/35 bg-night/55 text-gold-light"
        aria-hidden="true"
      >
        <ArrowUpRight size={15} strokeWidth={1.65} />
      </span>
      <div className="flex w-full flex-col items-center gap-1.5 px-5 pt-4 pb-5 text-center">
        {Icon && <Icon className="size-5 text-gold-light" strokeWidth={1.5} aria-hidden="true" />}
        <h2 className="font-display text-[clamp(1.7rem,2.4vw,2rem)] leading-tight font-semibold">
          {title}
        </h2>
      </div>
    </Link>
  )
}
