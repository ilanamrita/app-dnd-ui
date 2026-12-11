import mark from '../assets/grimoire-mark.svg'

export function BrandMark() {
  return (
    <span
      className="size-9 shrink-0 bg-gold"
      style={{ mask: `url("${mark}") center / contain no-repeat` }}
      aria-hidden="true"
    />
  )
}
