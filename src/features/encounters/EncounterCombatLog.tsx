import type { CombatEvent } from './encounter'

export function EncounterCombatLog({ entries, live = false }: { entries?: CombatEvent[]; live?: boolean }) {
  if (!live && !entries?.length) return null
  const ordered = live ? entries?.slice().reverse() : entries
  return (
    <div className="mt-4">
      <h3 className="text-sm font-semibold text-gold-light">Combat log</h3>
      <ol aria-live={live ? 'polite' : undefined} aria-relevant={live ? 'additions' : undefined} className="mt-2 max-h-72 space-y-2 overflow-y-auto text-sm">
        {ordered?.map(({ id, round, text }) => (
          <li key={id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
            <span className="text-muted">Round {round}</span>
            <span className="[overflow-wrap:anywhere]">{text}</span>
          </li>
        ))}
      </ol>
      {!ordered?.length && <p className="mt-2 text-sm text-muted">No combat events yet.</p>}
    </div>
  )
}
