import { ArrowLeft, ArrowRight, LockKeyhole, Plus, Swords, UserRound, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useOutletContext, useSearchParams } from 'react-router'
import encounterImage from '../assets/images/encounter-tracker.jpg'
import { BrandMark } from '../components/BrandMark'
import { SectionDivider } from '../components/SectionDivider'
import { CampaignPicker } from '../features/encounters/CampaignPicker'
import { CombatantCard } from '../features/encounters/CombatantCard'
import { EncounterNotes } from '../features/encounters/EncounterNotes'
import { EncounterWrapUp } from '../features/encounters/EncounterWrapUp'
import { MonsterPicker } from '../features/encounters/MonsterPicker'
import { advanceTurn, applyHealthAction, changeCombatant, defaultCombatantName, emptyEncounter, encounterComplete, highestCopyNumbers, newCombatant, nextEncounterSetup, nextLivingTurn, rollInitiative } from '../features/encounters/encounter'
import { useEncounterSave } from '../features/encounters/useEncounterSave'
import type { Campaign, Combatant, CombatantChanges, HealthAction, Monster } from '../features/encounters/encounter'
import type { SessionContext } from '../layouts/AppLayout'
import '../styles/encounter.css'

const actionButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-bold text-night disabled:opacity-50'
const primary = actionButton + ' bg-gold-light hover:bg-ivory'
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
  const { encounter, setEncounter, status, savedRevision, retry, reload } = useEncounterSave(storageKey)
  const [searchParams, setSearchParams] = useSearchParams()
  const campaignId = searchParams.get('campaign')
  const [campaignError, setCampaignError] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  const { combatants, round, turn, campaign } = encounter
  const canLoadCampaign = Boolean(campaignId && !campaign && combatants.length === 0 && status === 'ready')

  useEffect(() => {
    if (!campaignId || !canLoadCampaign) return
    const controller = new AbortController()

    async function loadCampaign(id: string) {
      try {
        const response = await fetch('/api/campaigns/' + encodeURIComponent(id), { signal: controller.signal })
        if (!response.ok) throw new Error('Campaign unavailable')
        const result: { campaign: Campaign; players: Monster[] } = await response.json()
        if (controller.signal.aborted) return
        const additions = result.players.map((player): Combatant => ({
          ...newCombatant({ ...player, id: 'player:' + player.id }, 1), kind: 'player',
        }))
        setEncounter((current) => current.combatants.length || current.campaign ? current
          : { ...current, campaign: result.campaign, combatants: additions })
        setSearchParams({}, { replace: true })
      } catch {
        if (!controller.signal.aborted) setCampaignError(true)
      }
    }

    void loadCampaign(campaignId)
    return () => controller.abort()
  }, [campaignId, canLoadCampaign, setEncounter, setSearchParams])

  const complete = encounterComplete(encounter)
  const showNotes = round > 0 && !complete && status !== 'loading' && status !== 'load-error'
  const active = combatants[turn]?.currentHp !== 0 ? combatants[turn] : undefined
  const rotation = [...combatants.slice(turn), ...combatants.slice(0, turn)].filter((combatant) => combatant.currentHp !== 0)
  const next = round > 0 ? nextLivingTurn(encounter) : undefined
  const advance = next !== undefined && next <= turn
  const copyCounts = new Map<string, number>()
  for (const { id } of combatants) copyCounts.set(id, (copyCounts.get(id) ?? 0) + 1)

  function defaultLabel(combatant: Combatant) {
    return defaultCombatantName(combatant, (copyCounts.get(combatant.id) ?? 0) > 1)
  }
  function combatantLabel(combatant: Combatant) {
    return combatant.customName?.trim() || defaultLabel(combatant)
  }

  const damageSources = round > 0 ? combatants.map((card) => ({ id: card.instanceId, label: combatantLabel(card) })) : []
  const hasMonster = combatants.some((combatant) => combatant.kind !== 'player')
  const needsPlayer = Boolean(campaign) && !combatants.some((combatant) => combatant.kind === 'player')
  const canStart = hasMonster && !needsPlayer && combatants.every((combatant) => combatant.initiative !== null)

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

  function updateCombatant(id: string, changes: CombatantChanges, conditionSourceId?: string) {
    setEncounter((current) => {
      const updated = changeCombatant(current, id, changes)
      if (!changes.conditions || current.round === 0) return updated
      const target = current.combatants.find((card) => card.instanceId === id)
      if (!target) return updated
      const source = current.combatants.find((card) => card.instanceId === conditionSourceId)
      const previous = target.conditions ?? []
      const label = combatantLabel(target)
      const added = changes.conditions.filter((condition) => !previous.some((entry) => entry.id === condition.id))
      const removed = previous.filter((condition) => !changes.conditions?.some((entry) => entry.id === condition.id))
      const events = [
        ...added.map(({ id, name, rounds }) => {
          const subject = source ? `${combatantLabel(source)} casts ${name} on ${label}` : `${label} gains ${name}`
          const duration = rounds === null ? 'until removed' : `for ${rounds} ${rounds === 1 ? 'round' : 'rounds'}`
          return { id: `applied:${id}`, round: current.round, text: `${subject} ${duration}.` }
        }),
        ...removed.map(({ id, name }) => ({ id: `removed:${id}`, round: current.round, text: `${name} is removed from ${label}.` })),
      ]
      return events.length ? { ...updated, combatLog: [...(updated.combatLog ?? []), ...events] } : updated
    })
  }

  function recordHealthAction(targetId: string, action: HealthAction, amount: number, sourceId: string) {
    const eventId = crypto.randomUUID()
    setEncounter((current) => {
      const target = current.combatants.find((card) => card.instanceId === targetId)
      if (!target || encounterComplete(current)) return current
      const source = current.combatants.find((card) => card.instanceId === sourceId)
      const changes = applyHealthAction(target, action, amount)
      const hpGained = (changes.currentHp ?? target.currentHp ?? 0) - (target.currentHp ?? 0)
      const tempHp = changes.tempHp ?? target.tempHp ?? 0
      const targetName = combatantLabel(target)
      let text: string
      if (action === 'damage') {
        text = source ? `${combatantLabel(source)} hits ${targetName} for ${amount} damage.`
          : `${targetName} takes ${amount} damage.`
        if (target.currentHp !== 0 && changes.currentHp === 0) text += ` ${targetName} drops to 0 HP.`
      } else if (action === 'heal' && hpGained > 0) {
        text = source ? `${combatantLabel(source)} heals ${targetName} for ${hpGained} HP.`
          : `${targetName} regains ${hpGained} HP.`
      } else if (action === 'temp' && tempHp > (target.tempHp ?? 0)) {
        text = source ? `${combatantLabel(source)} gives ${targetName} ${tempHp} temporary HP.`
          : `${targetName} now has ${tempHp} temporary HP.`
      } else {
        return current
      }
      const combatLog = [...(current.combatLog ?? []), { id: eventId, round: current.round, text }]
      return changeCombatant({ ...current, combatLog }, targetId, changes)
    })
  }

  function rollAllInitiative() {
    const rolled = combatants.map((combatant) => campaign && combatant.kind === 'player' ? combatant : ({
      ...combatant,
      initiative: rollInitiative(combatant.initiativeModifier),
    }))
    setEncounter({ ...encounter, combatants: rolled })
  }

  function start() {
    if (!canStart) return
    setConfirmClear(false)
    const ordered = [...combatants].sort((left, right) => (right.initiative ?? 0) - (left.initiative ?? 0))
    setEncounter({ ...encounter, combatants: ordered, round: 1, turn: Math.max(0, ordered.findIndex((combatant) => combatant.currentHp !== 0)) })
  }

  function updateEncounterName(name: string) {
    setEncounter((current) => ({ ...current, name }))
  }

  function prepareNextEncounter() {
    setConfirmClear(false)
    setNotesOpen(false)
    setEncounter(nextEncounterSetup)
  }

  function clearEncounter() {
    setConfirmClear(false)
    setNotesOpen(false)
    setEncounter(emptyEncounter)
  }

  return (
    <div className="mx-auto w-full max-w-[76rem] px-4 py-7 sm:px-10 sm:py-10">
      <title>Encounters | Tales at the Table</title>
      <Link className={secondary} to="/dashboard"><ArrowLeft size={16} aria-hidden="true" />Back to dashboard</Link>
      <section className="encounter-layout relative isolate mt-5 overflow-hidden rounded-xl border border-card-line bg-night shadow-2xl" data-notes-open={showNotes && notesOpen}>
        <img className="absolute inset-0 -z-20 size-full object-cover opacity-20" src={encounterImage} alt="" />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-night/30 to-night" />
        <div className={`encounter-content @container min-w-0 py-7 pl-4 sm:pl-8 ${showNotes ? 'pr-10' : 'pr-4 sm:pr-8'}`}>
          <div className="text-center">
            <SectionDivider />
            <h1 className="mt-3 font-display text-5xl font-semibold sm:text-7xl">Encounters</h1>
            {campaign && <p className="mt-2 text-gold-light">{campaign.name}{campaign.partyName && ' · ' + campaign.partyName}</p>}
            {campaignId && campaign?.id !== campaignId && status === 'ready' && (
              <div className="mt-3 text-sm text-muted" role="status">
                <p>{campaignError ? 'Couldn’t load this campaign.' : canLoadCampaign ? 'Loading campaign party…'
                  : 'A saved encounter is already open. End or clear it before opening a different campaign.'}</p>
              </div>
            )}
          </div>
          {status === 'saving' && <p role="status" className="mt-3 text-center text-sm text-muted">Saving encounter…</p>}
          {status === 'ready' && combatants.length > 0 && <p role="status" className="mt-3 text-center text-sm text-muted">Encounter saved</p>}
          {status === 'save-error' && <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm text-gold-light" role="status">
            Changes couldn’t be saved. <button type="button" className={secondary} onClick={retry}>Retry save</button>
          </div>}
          {status === 'conflict' && <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm text-gold-light" role="status">
            Another browser saved a newer version. <button type="button" className={secondary} onClick={reload}>Discard unsaved changes and reload</button>
          </div>}
          {(status === 'loading' || (canLoadCampaign && !campaignError)) ? <p role="status" className="my-8 text-center text-muted">Loading saved encounter…</p>
            : status === 'load-error' ? <div className="my-8 space-y-3 text-center" role="status">
              <p>Couldn’t load your saved encounter.</p>
              <button type="button" className={secondary} onClick={reload}>Retry loading</button>
            </div>
            : round === 0 ? (
            <>
              {!campaign && combatants.length === 0 && (
                <CampaignPicker onSelect={(id) => {
                  setCampaignError(false)
                  setSearchParams({ campaign: id }, { replace: true })
                }} />
              )}
              <label className="mx-auto mt-6 grid max-w-sm gap-1 text-sm text-muted">
                <span>Encounter name <span className="text-xs">(optional)</span></span>
                <input className={field} maxLength={100} placeholder="Ambush at the old bridge" value={encounter.name ?? ''}
                  onChange={(event) => updateEncounterName(event.target.value)} />
              </label>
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
                    const CombatantIcon = combatant.kind === 'player' ? UserRound : Swords
                    return (
                      <li key={combatant.instanceId} className="rounded-lg border border-card-line bg-night/90 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="flex min-w-0 items-center gap-2 break-words font-display text-2xl font-semibold"><CombatantIcon size={18} className="shrink-0 text-gold-light" aria-hidden="true" />{combatantLabel(combatant)}</h2>
                          <button type="button" className="rounded p-1 text-muted hover:text-ivory" aria-label={`Remove ${combatantLabel(combatant)}`}
                            onClick={() => setEncounter((current) => ({ ...current, combatants: current.combatants.filter((item) => item.instanceId !== combatant.instanceId) }))}><X size={18} /></button>
                        </div>
                        {combatant.kind !== 'player' && combatant.customName?.trim() && (
                          <p className="mt-1 text-xs text-gold-light">{combatant.name}</p>
                        )}
                        <p className="mt-1 text-sm text-muted">
                          {combatant.kind === 'player' && <>Player · </>}
                          {combatant.kind === 'player' && combatant.customName?.trim() && <>{defaultLabel(combatant)} · </>}
                          HP {combatant.kind === 'player'
                            ? `${combatant.currentHp ?? '—'} / ${combatant.hp ?? '—'}`
                            : combatant.hp ?? '—'} · AC {combatant.ac ?? '—'}
                        </p>
                        <label className="mt-3 block text-xs text-muted">Name <span className="opacity-80">(optional)</span>
                          <input className={field + ' mt-1'} type="text" maxLength={100} placeholder={defaultLabel(combatant)}
                            aria-label={`Name for ${defaultLabel(combatant)}`} value={combatant.customName ?? ''}
                            onChange={(event) => updateCombatant(combatant.instanceId, { customName: event.target.value })} />
                        </label>
                        <div className="mt-3 flex items-end gap-2">
                          {(!campaign || combatant.kind !== 'player') && <button type="button" className={secondary} onClick={() => updateCombatant(combatant.instanceId, { initiative: rollInitiative(modifier) })}>
                            <BrandMark compact />{modifier == null || modifier === 0 ? 'd20' : `d20 ${modifier > 0 ? '+' : '−'} ${Math.abs(modifier)}`}
                          </button>}
                          <label className="min-w-0 flex-1 text-xs text-muted">{campaign && combatant.kind === 'player' ? 'Enter player initiative' : 'Initiative'}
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
                {needsPlayer && <p className="text-sm text-muted">Add at least one player to the campaign before starting.</p>}
                {!hasMonster && <p className="text-sm text-muted">Add at least one monster to start.</p>}
                {hasMonster && !needsPlayer && !canStart && <p className="text-sm text-muted">Set initiative for every combatant to start.</p>}
                {campaign && !needsPlayer && round === 0 && <p className="text-sm text-muted">Enter player initiative manually before starting.</p>}
                {campaign && round === 0 && !combatants.length && <button type="button" className={secondary} onClick={clearEncounter}>Clear campaign setup</button>}
                {combatants.some((combatant) => !campaign || combatant.kind !== 'player') && (
                  <button type="button" className={secondary} onClick={rollAllInitiative}>
                    <BrandMark compact />{campaign ? 'Roll Monster Initiative' : 'Roll All Initiative'}
                  </button>
                )}
                <button type="button" className={primary} disabled={!canStart} onClick={start}>Start</button>
              </div>
            </>
          ) : complete ? (
            <div className="mx-auto mt-6 max-w-2xl space-y-4">
              <EncounterWrapUp encounter={encounter} savedRevision={savedRevision} onNewEncounter={prepareNextEncounter}
                onNameChange={updateEncounterName}
                onNotesChange={(notes) => setEncounter((current) => ({ ...current, notes }))} />
            </div>
          ) : (
            <>
              <div className="mt-6 grid items-start gap-4 @min-[40rem]:grid-cols-[9.5rem_minmax(0,1fr)]">
                <aside aria-labelledby="initiative-title" className="min-w-0 rounded-lg border border-card-line bg-night/90 p-3">
                  <h2 id="initiative-title" className="font-display text-3xl font-semibold">Initiative</h2>
                  <ol aria-label="Initiative order" className="mt-3 space-y-2">
                    {rotation.map((combatant) => (
                      <li key={combatant.instanceId} aria-current={active?.instanceId === combatant.instanceId ? 'step' : undefined}
                        className="flex min-w-0 items-center gap-2 rounded-md border border-card-line px-2 py-1.5 text-sm aria-[current=step]:border-gold-light aria-[current=step]:bg-gold/15">
                        <span className="shrink-0 font-semibold text-gold-light">{combatant.initiative}</span>
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                          {combatantLabel(combatant)}
                          {combatant.kind !== 'player' && combatant.customName?.trim() && (
                            <span className="block text-xs text-muted">{combatant.name}</span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ol>
                  <div className="my-3" role="status">
                    <p className="text-sm font-medium text-gold-light">Round {round}</p>
                    <p className="text-sm [overflow-wrap:anywhere] text-muted">{active ? `${combatantLabel(active)}’s turn` : 'All combatants defeated'}</p>
                  </div>
                  <button type="button" className={(advance ? actionButton + ' bg-red-300 hover:bg-red-200' : primary) + ' w-full'}
                    disabled={next === undefined} onClick={() => setEncounter(advanceTurn)}>
                    {advance ? 'Advance' : 'Next turn'} <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </aside>
                <div className="grid min-w-0 gap-3 @min-[32rem]:grid-cols-2">
                  {combatants.map((combatant) => (
                    <CombatantCard key={combatant.instanceId} combatant={combatant} label={combatantLabel(combatant)}
                      active={active?.instanceId === combatant.instanceId} activeId={active?.instanceId} sources={damageSources}
                      onHealthAction={(action, amount, sourceId) => recordHealthAction(combatant.instanceId, action, amount, sourceId)}
                      onChange={(changes, conditionSourceId) => updateCombatant(combatant.instanceId, changes, conditionSourceId)} />
                  ))}
                </div>
              </div>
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
        </div>
        {showNotes && (
          <EncounterNotes open={notesOpen} onOpenChange={setNotesOpen} notes={encounter.notes ?? []} combatLog={encounter.combatLog}
            onChange={(notes) => setEncounter((current) => ({ ...current, notes }))} />
        )}
      </section>
      {pickerOpen && <MonsterPicker onAdd={addMonsters} onClose={() => setPickerOpen(false)} />}
    </div>
  )
}
