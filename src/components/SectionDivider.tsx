import { Sparkle } from 'lucide-react'

export function SectionDivider() {
  return (
    <div className="flex items-center justify-center gap-3 text-gold/75" aria-hidden="true">
      <span className="h-px w-13 bg-linear-to-r from-transparent to-gold/55" />
      <Sparkle className="size-3.5" strokeWidth={1.45} />
      <span className="h-px w-13 bg-linear-to-l from-transparent to-gold/55" />
    </div>
  )
}
