import type { Encounter } from './encounter'

export function EncounterOutcome({ encounter }: { encounter: Encounter }) {
  const copies = new Map<string, number>()
  for (const card of encounter.combatants) copies.set(card.id, (copies.get(card.id) ?? 0) + 1)

  const groups = [
    { title: 'Defeated monsters', cards: encounter.combatants.filter((card) => card.kind !== 'player') },
    { title: 'Party', cards: encounter.combatants.filter((card) => card.kind === 'player') },
  ]

  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      {groups.filter(({ cards }) => cards.length > 0).map(({ title, cards }) => (
        <div key={title} className="min-w-0">
          <h3 className="text-sm font-semibold text-gold-light">{title}</h3>
          <ul className="mt-2 divide-y divide-card-line">
            {cards.map((card) => {
              const customName = card.customName?.trim()
              const numbered = card.copyNumber > 1 || (copies.get(card.id) ?? 0) > 1
              const originalName = numbered ? `${card.name} ${card.copyNumber}` : card.name
              return (
                <li key={card.instanceId} className="flex items-start justify-between gap-3 py-2 text-sm">
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    {customName || originalName}
                    {customName && <span className="block text-xs text-muted">{originalName}</span>}
                  </div>
                  {card.kind === 'player' && <span className="shrink-0 text-right text-muted">
                    {card.currentHp ?? '—'}{card.hp != null && ` / ${card.hp}`} HP
                    {card.currentHp === 0 && <span className="block text-xs text-red-200">At 0 HP</span>}
                  </span>}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
