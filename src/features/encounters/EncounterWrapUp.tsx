import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { EncounterNoteEditor } from './EncounterNotes'
import { EncounterCombatLog } from './EncounterCombatLog'
import { EncounterOutcome } from './EncounterOutcome'
import { combatButton, combatInput } from './combatStyles'
import type { Encounter, EncounterNote } from './encounter'

export function EncounterWrapUp({ encounter, savedRevision, onNameChange, onNotesChange, onNewEncounter }: {
  encounter: Encounter
  savedRevision: number | null
  onNameChange: (name: string) => void
  onNotesChange: (notes: EncounterNote[]) => void
  onNewEncounter: () => void
}) {
  const confirmation = useRef<HTMLDialogElement>(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [archivedRevision, setArchivedRevision] = useState<number | null>(null)
  const [error, setError] = useState('')
  const campaignId = encounter.campaign?.id
  const encodedId = campaignId && encodeURIComponent(campaignId)
  const archived = !dirty && archivedRevision !== null && archivedRevision === savedRevision
  const needsArchive = Boolean(encodedId) && !archived
  const canArchive = !dirty && !saving && savedRevision !== null

  async function archive() {
    if (!encodedId || !canArchive || savedRevision === null) return false
    setSaving(true)
    setError('')
    try {
      const response = await fetch(`/api/campaigns/${encodedId}/encounters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision: savedRevision }),
      })
      if (response.status === 409) {
        setError('The encounter changed in another browser. Reload the latest encounter before saving it to history.')
      } else if (response.status === 404) {
        setError('This campaign is no longer available.')
      } else if (!response.ok) {
        throw new Error('Could not archive encounter')
      } else {
        setArchivedRevision(savedRevision)
        return true
      }
    } catch {
      setError('Couldn’t save to campaign history. Try again.')
    } finally {
      setSaving(false)
    }
    return false
  }

  async function startNew() {
    if (needsArchive && !(await archive())) return
    confirmation.current?.close()
    onNewEncounter()
  }

  return (
    <>
      <section className="rounded-lg border border-card-line bg-night/90 p-5">
        <h2 className="font-display text-4xl font-semibold">Encounter complete</h2>
        <p className="mt-2 text-muted">All monsters defeated · Round {encounter.round}</p>
        <label className="mt-4 grid max-w-sm gap-1 text-sm text-muted">
          <span>Encounter name <span className="text-xs">(optional)</span></span>
          <input className={combatInput} maxLength={100} placeholder="Ambush at the old bridge"
            value={encounter.name ?? ''} disabled={saving} onChange={(event) => onNameChange(event.target.value)} />
        </label>
        <EncounterOutcome encounter={encounter} />
        <EncounterCombatLog entries={encounter.combatLog} />
      </section>
      <section className="rounded-lg border border-card-line bg-night/90 p-5">
        <h3 className="font-display text-3xl font-semibold">Encounter notes</h3>
        <fieldset disabled={saving}>
          <EncounterNoteEditor notes={encounter.notes ?? []} onChange={onNotesChange} onDraftChange={setDirty} />
        </fieldset>
      </section>
      {encodedId && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={combatButton + ' border-gold-light text-gold-light'}
              disabled={!canArchive || archived} onClick={() => void archive()}>
              {saving ? 'Saving to campaign…' : archived ? 'Saved to campaign' : 'Save to campaign'}
            </button>
            <Link className={combatButton} to={`/story-tracker?campaign=${encodedId}`}>View in Story Tracker</Link>
          </div>
          {dirty && <p className="text-sm text-muted">Finish or cancel your note before saving to the campaign.</p>}
          {archived && <p className="text-sm text-gold-light" role="status">Saved to {encounter.campaign?.name}.</p>}
          {error && <p className="text-sm text-red-200" role="alert">{error}</p>}
        </div>
      )}
      <div className="flex justify-end">
        <button type="button" className={combatButton + ' border-gold-light text-gold-light'}
          aria-haspopup="dialog" disabled={saving} onClick={() => {
            setError('')
            confirmation.current?.showModal()
          }}>
          New encounter
        </button>
      </div>
      <dialog ref={confirmation} onCancel={(event) => { if (saving) event.preventDefault() }} aria-labelledby="new-encounter-title" aria-describedby="new-encounter-description"
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-card-line bg-night p-5 text-ivory shadow-2xl backdrop:bg-black/65">
        <h3 id="new-encounter-title" className="font-display text-3xl font-semibold">Start a new encounter?</h3>
        <p id="new-encounter-description" className="mt-2 text-sm text-muted">
          {needsArchive
            ? 'Save this encounter and its notes to the campaign before starting a new one.'
            : 'The completed encounter will close.'}
          {' The party carries over with blank initiative scores. Add new monsters in setup.'}
        </p>
        {needsArchive && dirty && <p className="mt-2 text-sm text-gold-light">Choose Keep encounter to finish or cancel your note.</p>}
        {needsArchive && !dirty && savedRevision === null && <p className="mt-2 text-sm text-muted">Return to the encounter if its progress needs to be saved again.</p>}
        {error && <p className="mt-2 text-sm text-red-200" role="alert">{error}</p>}
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" className={combatButton + ' border-gold-light text-gold-light'}
            disabled={saving} onClick={() => confirmation.current?.close()}>Keep encounter</button>
          <button type="button" className={combatButton} disabled={needsArchive && !canArchive}
            onClick={() => void startNew()}>
            {saving ? 'Saving to campaign…' : needsArchive ? 'Save and start new encounter' : 'Start new encounter'}
          </button>
        </div>
      </dialog>
    </>
  )
}
