import type { CombatEvent } from './encounter'

export function EncounterCombatLog({ entries }: { entries?: CombatEvent[] }) {
  if (!entries?.length) return null
  return (
    <div className="mt-4">
      <h3 className="text-sm font-semibold text-gold-light">Combat log</h3>
      <ol className="mt-2 max-h-72 space-y-2 overflow-y-auto text-sm">
        {entries.map(({ id, round, text }) => (
          <li key={id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
            <span className="text-muted">Round {round}</span>
            <span className="[overflow-wrap:anywhere]">{text}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
