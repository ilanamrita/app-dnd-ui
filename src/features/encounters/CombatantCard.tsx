import { Heart, Shield, Skull } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Combatant, CombatantChanges, HealthAction, SpellSlot } from './encounter'
import { combatButton, combatInput } from './combatStyles'

const conditionNames = [
  'Blinded', 'Charmed', 'Deafened', 'Exhaustion', 'Frightened', 'Grappled', 'Incapacitated',
  'Invisible', 'Paralyzed', 'Petrified', 'Poisoned', 'Prone', 'Restrained', 'Stunned', 'Unconscious',
]
const healthActions = [['damage', 'Damage'], ['temp', 'Temp HP'], ['heal', 'Heal']] as const
const healthSourceLabels = { temp: 'Temporary HP source', heal: 'Healing source' }

interface CombatantCardProps {
  combatant: Combatant
  label: string
  active: boolean
  sources: { id: string; label: string }[]
  activeId?: string
  onHealthAction: (action: HealthAction, amount: number, sourceId: string) => void
  onChange: (changes: CombatantChanges, conditionSourceId?: string) => void
}

function wholeNumber(value: string, min: number): number | null {
  const parsed = Number(value)
  return value.trim() && Number.isSafeInteger(parsed) && parsed >= min ? parsed : null
}

export function CombatantCard({ combatant, label, active, sources, activeId, onHealthAction, onChange }: CombatantCardProps) {
  const [healthAction, setHealthAction] = useState<(typeof healthActions)[number][0] | null>(null)
  const [conditionType, setConditionType] = useState('')
  const [conditionSource, setConditionSource] = useState<string | null>(null)
  const [timed, setTimed] = useState(true)
  const conditions = combatant.conditions ?? []
  const slots = combatant.spellSlots ?? []
  const defeated = combatant.currentHp === 0

  function changeHealth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const amount = wholeNumber(String(values.get('amount') ?? ''), 1)
    if (amount === null || healthAction === null) return
    const sourceId = healthAction === 'damage' ? activeId ?? '' : String(values.get('source') ?? '')
    onHealthAction(healthAction, amount, sourceId)
    setHealthAction(null)
  }

  function addCondition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const name = (conditionType === 'custom' ? String(values.get('custom') ?? '') : conditionType).trim()
    const rounds = timed ? wholeNumber(String(values.get('rounds') ?? ''), 1) : null
    if (!name || (timed && rounds === null)) return
    onChange({ conditions: [...conditions, { id: crypto.randomUUID(), name, rounds }] }, String(values.get('source') ?? ''))
    setConditionSource(null)
    event.currentTarget.reset()
    const details = event.currentTarget.closest('details')
    if (details) {
      details.open = false
      details.querySelector('summary')?.focus()
    }
    setConditionType('')
    setTimed(true)
  }

  function setSlots(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const level = Number(values.get('level'))
    const total = wholeNumber(String(values.get('total') ?? ''), 0)
    if (total === null) return
    const previous = slots.find((slot) => slot.level === level)
    const spent = previous ? previous.total - previous.remaining : 0
    const updated: SpellSlot[] = slots.filter((slot) => slot.level !== level)
    if (total > 0) updated.push({ level, total, remaining: Math.max(0, total - spent) })
    onChange({ spellSlots: updated.sort((a, b) => a.level - b.level) })
  }

  function changeRemaining(level: number, by: number) {
    onChange({ spellSlots: slots.map((slot) => slot.level === level
      ? { ...slot, remaining: Math.min(slot.total, Math.max(0, slot.remaining + by)) }
      : slot) })
  }

  return (
    <article aria-label={label} className={`min-w-0 space-y-4 rounded-lg border p-4 ${active ? 'border-gold-light bg-gold/15 shadow-md' : 'border-card-line bg-night/90'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="[overflow-wrap:anywhere] font-display text-3xl leading-none font-semibold">{label}</h3>
          {combatant.kind === 'player' ? <p className="mt-1 text-xs text-gold-light">Player</p>
            : combatant.customName?.trim() && <p className="mt-1 text-xs text-gold-light">{combatant.name}</p>}
        </div>
        {defeated && <span className="flex items-center gap-1 text-xs text-red-300"><Skull size={17} aria-hidden="true" />Defeated</span>}
        {active && <span className="text-xs font-medium text-gold-light">Current turn</span>}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span className="inline-flex items-center gap-1 text-red-200">
          <Heart size={16} aria-hidden="true" /> HP {combatant.currentHp ?? '—'}{combatant.hp != null && ` / ${combatant.hp}`}
        </span>
        {!!combatant.tempHp && <span className="text-pink-200">Temp HP {combatant.tempHp}</span>}
        <label className="inline-flex items-center gap-1 text-sky-200">
          <Shield size={16} aria-hidden="true" /> AC
          <input type="number" min="0" step="1" className={combatInput + ' w-16'} aria-label={`AC for ${label}`}
            value={combatant.ac ?? ''} onChange={(event) => onChange({ ac: wholeNumber(event.target.value, 0) })} />
        </label>
        {combatant.hp === null && (
          <form className="flex items-end gap-2" onSubmit={(event) => {
            event.preventDefault()
            const hp = wholeNumber(String(new FormData(event.currentTarget).get('hp') ?? ''), 1)
            if (hp !== null) onChange({ hp, currentHp: Math.min(combatant.currentHp ?? hp, hp) })
          }}>
            <label className="grid gap-1 text-xs text-muted">Max HP
              <input name="hp" type="number" min="1" step="1" className={combatInput + ' w-20'} aria-label={`Set max HP for ${label}`} required />
            </label>
            <button type="submit" className={combatButton}>Set HP</button>
          </form>
        )}
      </div>
      <div className="flex flex-wrap gap-2" aria-label="HP actions">
        {healthActions.map(([action, title]) => (
          <button type="button" key={action} className={combatButton} aria-pressed={healthAction === action}
            disabled={(action !== 'temp' && combatant.currentHp === null) || (action === 'heal' && combatant.hp === null)}
            onClick={() => setHealthAction(healthAction === action ? null : action)}>{title}</button>
        ))}
      </div>
      {healthAction && (
        <form key={healthAction} onSubmit={changeHealth} className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-muted">{healthActions.find(([action]) => action === healthAction)?.[1]} amount
            <input className={combatInput + ' mt-1 block w-24'} name="amount" type="number" min="1" step="1" autoFocus required />
          </label>
          {healthAction !== 'damage' && <label className="text-xs text-muted">
            {healthSourceLabels[healthAction]}
            <select name="source" className={combatInput + ' mt-1 block w-full max-w-48'}
              defaultValue={activeId ?? ''}>
              <option value="">Unspecified</option>
              {sources.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>}
          <button className={combatButton} type="submit">Apply</button>
        </form>
      )}

      {conditions.length > 0 && (
        <ul aria-label="Conditions" className="flex flex-wrap gap-2">
          {conditions.map((condition) => (
            <li key={condition.id} className="inline-flex max-w-full items-center gap-2 rounded-md border border-gold/45 bg-black/25 px-2 py-1 text-xs">
              <span className="min-w-0 break-words">{condition.name} · {condition.rounds === null ? 'Until removed' : `${condition.rounds} round${condition.rounds === 1 ? '' : 's'}`}</span>
              <button type="button" aria-label={`Remove ${condition.name} from ${label}`} className="shrink-0 rounded px-1 text-gold-light hover:text-ivory"
                onClick={() => onChange({ conditions: conditions.filter((entry) => entry.id !== condition.id) })}>×</button>
            </li>
          ))}
        </ul>
      )}
      <details className="border-t border-card-line/65 pt-2">
        <summary className="cursor-pointer text-sm text-gold-light">Add condition</summary>
        <form className="mt-2 grid gap-2" onSubmit={addCondition}>
          <label className="grid gap-1 text-xs text-muted">Condition
            <select className={combatInput} aria-label="Condition" value={conditionType} onChange={(event) => setConditionType(event.target.value)} required>
              <option value="">Select condition</option>
              {conditionNames.map((name) => <option key={name}>{name}</option>)}
              <option value="custom">Custom condition</option>
            </select>
          </label>
          {conditionType === 'custom' && <label className="grid gap-1 text-xs text-muted">Custom condition name
            <input name="custom" maxLength={80} className={combatInput} required />
          </label>}
          <label className="grid gap-1 text-xs text-muted">Condition source
            <select name="source" className={combatInput} value={conditionSource ?? activeId ?? ''}
              onChange={(event) => setConditionSource(event.target.value)}>
              <option value="">Unspecified</option>
              {sources.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs text-muted">Duration
            <select className={combatInput} aria-label="Duration" value={timed ? 'rounds' : 'manual'} onChange={(event) => setTimed(event.target.value === 'rounds')}>
              <option value="rounds">Rounds</option><option value="manual">Until removed</option>
            </select>
          </label>
          {timed && <label className="grid gap-1 text-xs text-muted">Rounds
            <input name="rounds" className={combatInput + ' w-24'} type="number" min="1" step="1" defaultValue="1" required />
          </label>}
          <button className={combatButton + ' justify-self-start'} type="submit">Apply condition</button>
        </form>
      </details>

      {combatant.kind !== 'player' && (
        <>
          {slots.length > 0 && (
            <ul aria-label="Spell slots" className="space-y-1">
              {slots.map((slot) => (
                <li key={slot.level} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="mr-auto">Level {slot.level} · {slot.remaining}/{slot.total}</span>
                  <button className={combatButton} type="button" aria-label={`Spend level ${slot.level} spell slot for ${label}`}
                    disabled={slot.remaining === 0} onClick={() => changeRemaining(slot.level, -1)}>−</button>
                  <button className={combatButton} type="button" aria-label={`Restore level ${slot.level} spell slot for ${label}`}
                    disabled={slot.remaining === slot.total} onClick={() => changeRemaining(slot.level, 1)}>+</button>
                </li>
              ))}
            </ul>
          )}
          <details className="border-t border-card-line/65 pt-2">
            <summary className="cursor-pointer text-sm text-gold-light">Set spell slots</summary>
            <form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={setSlots}>
              <label className="grid gap-1 text-xs text-muted">Spell level
                <select name="level" className={combatInput} aria-label="Spell level">
                  {Array.from({ length: 9 }, (_, index) => <option key={index + 1}>{index + 1}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-xs text-muted">Total slots
                <input name="total" type="number" className={combatInput + ' w-20'} min="0" step="1" required />
              </label>
              <button type="submit" className={combatButton}>Save slots</button>
            </form>
          </details>
        </>
      )}
    </article>
  )
}
