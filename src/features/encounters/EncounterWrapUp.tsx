import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { EncounterNoteEditor } from './EncounterNotes'
import { EncounterCombatLog } from './EncounterCombatLog'
import { EncounterOutcome } from './EncounterOutcome'
import { combatButton } from './combatStyles'
import type { Encounter, EncounterNote } from './encounter'

export function EncounterWrapUp({ encounter, savedRevision, onNotesChange, onNewEncounter }: {
  encounter: Encounter
  savedRevision: number | null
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
  const archived = archivedRevision !== null && archivedRevision === savedRevision

  async function archive() {
    if (!encodedId || savedRevision === null || dirty || saving) return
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
      }
    } catch {
      setError('Couldn’t save to campaign history. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <section className="rounded-lg border border-card-line bg-night/90 p-5">
        <h2 className="font-display text-4xl font-semibold">Encounter complete</h2>
        <p className="mt-2 text-muted">All monsters defeated · Round {encounter.round}</p>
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
              disabled={dirty || saving || savedRevision === null || archived} onClick={() => void archive()}>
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
          aria-haspopup="dialog" disabled={saving} onClick={() => confirmation.current?.showModal()}>
          New encounter
        </button>
      </div>
      <dialog ref={confirmation} aria-labelledby="new-encounter-title" aria-describedby="new-encounter-description"
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-card-line bg-night p-5 text-ivory shadow-2xl backdrop:bg-black/65">
        <h3 id="new-encounter-title" className="font-display text-3xl font-semibold">Start a new encounter?</h3>
        <p id="new-encounter-description" className="mt-2 text-sm text-muted">
          The current encounter and its notes will be cleared from the tracker.
          {encodedId && ' You can save them to the campaign before starting over.'}
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" className={combatButton + ' border-gold-light text-gold-light'}
            onClick={() => confirmation.current?.close()}>Keep encounter</button>
          <button type="button" className={combatButton} onClick={() => {
            confirmation.current?.close()
            onNewEncounter()
          }}>Start new encounter</button>
        </div>
      </dialog>
    </>
  )
}
