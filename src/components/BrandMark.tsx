import mark from '../assets/grimoire-mark.svg'

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={compact ? "size-[18px] shrink-0 bg-current" : "size-9 shrink-0 bg-gold"}
      style={{ mask: `url("${mark}") center / contain no-repeat` }}
      aria-hidden="true"
    />
  )
}
