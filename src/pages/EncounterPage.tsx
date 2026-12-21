import { ArrowLeft, ArrowRight, LockKeyhole, Plus, Swords, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useOutletContext } from 'react-router'
import encounterImage from '../assets/images/encounter-tracker.jpg'
import { BrandMark } from '../components/BrandMark'
import { SectionDivider } from '../components/SectionDivider'
import { MonsterPicker } from '../features/encounters/MonsterPicker'
import { emptyEncounter, highestCopyNumbers, loadEncounter, newCombatant, rollInitiative } from '../features/encounters/encounter'
import type { Combatant, Monster } from '../features/encounters/encounter'
import type { SessionContext } from '../layouts/AppLayout'
import '../styles/encounter.css'

const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-gold-light px-5 py-2.5 text-sm font-bold text-night hover:bg-ivory disabled:opacity-50'
const secondary = 'back-link inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium'
const field = 'w-full rounded-md border border-card-line bg-night px-2 py-2 text-ivory'

export function EncounterPage() {
  const { profile } = useOutletContext<SessionContext>()
  if (profile?.userType !== 'dm') return <Navigate to="/dashboard" replace />
  if (!profile.accountId) {
    return <p className="p-8 text-center text-muted">Log out and sign back in to open your encounter tracker.</p>
  }

  return <EncounterWorkspace key={profile.accountId} storageKey={`tales-at-the-table:encounter:${profile.accountId}`} />
}

function EncounterWorkspace({ storageKey }: { storageKey: string }) {
  const [encounter, setEncounter] = useState(() => loadEncounter(storageKey))
  const [pickerOpen, setPickerOpen] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [storageError, setStorageError] = useState(false)
  const { combatants, round, turn } = encounter
  const active = combatants[turn]
  const copyCounts = new Map<string, number>()
  for (const { id } of combatants) copyCounts.set(id, (copyCounts.get(id) ?? 0) + 1)

  function defaultLabel(combatant: Combatant) {
    return combatant.copyNumber > 1 || (copyCounts.get(combatant.id) ?? 0) > 1
      ? `${combatant.name} ${combatant.copyNumber}`
      : combatant.name
  }
  function combatantLabel(combatant: Combatant) {
    return combatant.customName?.trim() || defaultLabel(combatant)
  }

  const canStart = combatants.length > 0 && combatants.every((combatant) => combatant.initiative !== null)

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(encounter))
    } catch {
      setStorageError(true)
    }
  }, [encounter, storageKey])

  function addMonsters(monsters: Monster[]) {
    setEncounter((current) => {
      const numbers = highestCopyNumbers(current.combatants)
      const additions = monsters.map((monster) => {
        const copyNumber = (numbers.get(monster.id) ?? 0) + 1
        numbers.set(monster.id, copyNumber)
        return newCombatant(monster, copyNumber)
      })
      return { ...current, combatants: [...current.combatants, ...additions] }
    })
    setPickerOpen(false)
  }

  function updateCombatant(id: string, changes: Partial<Pick<Combatant, 'initiative' | 'currentHp' | 'customName'>>) {
    setEncounter((current) => ({
      ...current,
      combatants: current.combatants.map((combatant) => combatant.instanceId === id ? { ...combatant, ...changes } : combatant),
    }))
  }

  function rollAllInitiative() {
    const rolled = combatants.map((combatant) => ({
      ...combatant,
      initiative: rollInitiative(combatant.initiativeModifier),
    }))
    setEncounter({ ...encounter, combatants: rolled })
  }

  function start() {
    if (!canStart) return
    setConfirmClear(false)
    setEncounter({
      combatants: [...combatants].sort((left, right) => (right.initiative ?? 0) - (left.initiative ?? 0)),
      round: 1,
      turn: 0,
    })
  }

  function clearEncounter() {
    setConfirmClear(false)
    setEncounter(emptyEncounter)
  }

  function nextTurn() {
    setEncounter((current) => {
      const turnIndex = (current.turn + 1) % current.combatants.length
      return { ...current, turn: turnIndex, round: current.round + (turnIndex === 0 ? 1 : 0) }
    })
  }

  return (
    <div className="mx-auto w-full max-w-[76rem] px-4 py-7 sm:px-10 sm:py-10">
      <title>Encounters | Tales at the Table</title>
      <Link className={secondary} to="/dashboard"><ArrowLeft size={16} aria-hidden="true" />Back to dashboard</Link>
      <section className="relative isolate mt-5 overflow-hidden rounded-xl border border-card-line bg-night px-4 py-7 shadow-2xl sm:px-8">
        <img className="absolute inset-0 -z-20 size-full object-cover opacity-20" src={encounterImage} alt="" />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-night/30 to-night" />
        <div className="text-center">
          <SectionDivider />
          <h1 className="mt-3 font-display text-5xl font-semibold sm:text-7xl">Encounters</h1>
        </div>
        {storageError && <p role="status" className="mt-4 text-center text-sm text-gold-light">Browser storage is unavailable. Changes may be lost on refresh.</p>}
        {round === 0 ? (
          <>
            <button type="button" aria-haspopup="dialog" onClick={() => setPickerOpen(true)}
              className="encounter-chest mx-auto my-8 flex cursor-pointer flex-col items-center gap-4 rounded-md text-gold-light hover:text-ivory">
              <span className="encounter-chest-art" aria-hidden="true"><LockKeyhole size={28} /></span>
              <span className={secondary}>Select combatants</span>
            </button>
            {combatants.length === 0 ? (
              <div className="grid grid-cols-5 gap-2 sm:gap-4" aria-hidden="true">
                {Array.from({ length: 5 }, (_, index) => <span key={index} className="grid h-16 place-items-center rounded-lg border border-dashed border-card-line/70 bg-night/60 text-gold/45 sm:h-24"><Plus size={20} /></span>)}
              </div>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {combatants.map((combatant) => {
                  const modifier = combatant.initiativeModifier
                  return (
                    <li key={combatant.instanceId} className="rounded-lg border border-card-line bg-night/90 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="flex min-w-0 items-center gap-2 break-words font-display text-2xl font-semibold"><Swords size={18} className="shrink-0 text-gold-light" aria-hidden="true" />{combatantLabel(combatant)}</h2>
                        <button type="button" className="rounded p-1 text-muted hover:text-ivory" aria-label={`Remove ${combatantLabel(combatant)}`}
                          onClick={() => setEncounter((current) => ({ ...current, combatants: current.combatants.filter((item) => item.instanceId !== combatant.instanceId) }))}><X size={18} /></button>
                      </div>
                      <p className="mt-1 text-sm text-muted">
                        {combatant.customName?.trim() && <>{defaultLabel(combatant)} · </>}
                        HP {combatant.hp ?? '—'} · AC {combatant.ac ?? '—'}
                      </p>
                      <label className="mt-3 block text-xs text-muted">Name <span className="opacity-80">(optional)</span>
                        <input className={field + ' mt-1'} type="text" maxLength={100} placeholder={defaultLabel(combatant)}
                          aria-label={`Name for ${defaultLabel(combatant)}`} value={combatant.customName ?? ''}
                          onChange={(event) => updateCombatant(combatant.instanceId, { customName: event.target.value })} />
                      </label>
                      <div className="mt-3 flex items-end gap-2">
                        <button type="button" className={secondary} onClick={() => updateCombatant(combatant.instanceId, { initiative: rollInitiative(modifier) })}>
                          <BrandMark compact />{modifier == null || modifier === 0 ? 'd20' : `d20 ${modifier > 0 ? '+' : '−'} ${Math.abs(modifier)}`}
                        </button>
                        <label className="min-w-0 flex-1 text-xs text-muted">Initiative
                          <input className={field + ' mt-1'} type="number" step="1" aria-label={`Initiative for ${combatantLabel(combatant)}`} value={combatant.initiative ?? ''}
                            onChange={(event) => {
                              const value = event.target.valueAsNumber
                              updateCombatant(combatant.instanceId, { initiative: Number.isSafeInteger(value) ? value : null })
                            }} />
                        </label>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
            <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
              {combatants.length > 0 && (
                confirmClear ? (
                  <div className="mr-auto flex flex-wrap items-center gap-2">
                    <button type="button" className={secondary} onClick={() => setConfirmClear(false)}>Keep monsters</button>
                    <button type="button" className={secondary} onClick={clearEncounter}>Confirm removal</button>
                  </div>
                ) : (
                  <button type="button" className={secondary + ' mr-auto'} onClick={() => setConfirmClear(true)}>Remove All</button>
                )
              )}
              {!canStart && <p className="text-sm text-muted">{combatants.length ? 'Set initiative for every combatant to start.' : 'Select at least one monster to start.'}</p>}
              {combatants.length > 0 && (
                <button type="button" className={secondary} onClick={rollAllInitiative}>
                  <BrandMark compact />Roll All Initiative
                </button>
              )}
              <button type="button" className={primary} disabled={!canStart} onClick={start}>Start</button>
            </div>
          </>
        ) : (
          <>
            <div className="my-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-card-line bg-night/90 p-4">
              <div role="status">
                <p className="text-sm text-gold-light">Round {round}</p>
                <h2 className="font-display text-3xl font-semibold">{combatantLabel(active)}’s turn</h2>
              </div>
              <button type="button" className={primary} onClick={nextTurn}>Next turn <ArrowRight size={16} aria-hidden="true" /></button>
            </div>
            <ol aria-label="Initiative order" className="space-y-2">
              {combatants.map((combatant, index) => (
                <li key={combatant.instanceId} aria-current={index === turn ? 'step' : undefined}
                  className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border px-4 py-3 ${index === turn ? 'border-gold-light bg-gold/15' : 'border-card-line bg-night/90'}`}>
                  <span className="min-w-8 text-center font-semibold text-gold-light" aria-label={`Initiative ${combatant.initiative}`}>{combatant.initiative}</span>
                  <span className="min-w-28 flex-1 break-words font-display text-2xl font-semibold">{combatantLabel(combatant)}</span>
                  <span className="text-sm text-muted">AC {combatant.ac ?? '—'}</span>
                  <label className="flex items-center gap-2 text-sm text-muted">HP
                    <input className={field + ' w-20'} type="number" min="0" step="1" aria-label={`Current HP for ${combatantLabel(combatant)}`} value={combatant.currentHp ?? ''}
                      onChange={(event) => {
                        const value = event.target.valueAsNumber
                        updateCombatant(combatant.instanceId, { currentHp: Number.isSafeInteger(value) ? Math.max(0, value) : null })
                      }} />
                    {combatant.hp != null && <span>/ {combatant.hp}</span>}
                  </label>
                </li>
              ))}
            </ol>
            <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
              {confirmClear ? (
                <>
                  <p className="text-sm text-muted">Clear this encounter and its progress?</p>
                  <button type="button" className={secondary} onClick={() => setConfirmClear(false)}>Keep encounter</button>
                  <button type="button" className={primary} onClick={clearEncounter}>Clear encounter</button>
                </>
              ) : <button type="button" className={secondary} onClick={() => setConfirmClear(true)}>End encounter</button>}
            </div>
          </>
        )}
      </section>
      {pickerOpen && <MonsterPicker onAdd={addMonsters} onClose={() => setPickerOpen(false)} />}
    </div>
  )
}
