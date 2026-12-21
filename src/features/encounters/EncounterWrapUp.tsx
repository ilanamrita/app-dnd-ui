import { useEffect, useRef, useState } from 'react'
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
  const [archiveResult, setArchiveResult] = useState<{ key: string; error: string } | null>(null)
  const [retry, setRetry] = useState(0)
  const campaignId = encounter.campaign?.id
  const key = campaignId && savedRevision !== null ? `${campaignId}:${savedRevision}:${retry}` : null
  const result = archiveResult?.key === key ? archiveResult : null
  const canStartNew = !campaignId || (!dirty && result !== null && !result.error)

  useEffect(() => {
    if (!key || !campaignId || savedRevision === null) return
    let current = true

    async function saveToStoryTracker(id: string, requestKey: string, revision: number) {
      let error = ''
      try {
        const response = await fetch(`/api/campaigns/${encodeURIComponent(id)}/encounters`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ revision }),
          keepalive: true,
        })
        if (response.status === 409) {
          error = 'The encounter changed in another browser. Reopen the tracker to load the latest encounter.'
        } else if (response.status === 404) {
          error = 'This campaign is no longer available.'
        } else if (!response.ok) {
          throw new Error('Could not archive encounter')
        }
      } catch {
        error = 'Couldn’t save the encounter to Story Tracker.'
      }
      if (current) setArchiveResult({ key: requestKey, error })
    }

    void saveToStoryTracker(campaignId, key, savedRevision)
    return () => { current = false }
  }, [campaignId, key, savedRevision])

  const archiveError = result?.error && (
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-sm text-red-200" role="alert">{result.error}</p>
      <button type="button" className={combatButton} onClick={() => setRetry((attempt) => attempt + 1)}>Retry save</button>
    </div>
  )

  function startNew() {
    if (!canStartNew) return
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
            value={encounter.name ?? ''} onChange={(event) => onNameChange(event.target.value)} />
        </label>
        <EncounterOutcome encounter={encounter} />
        <EncounterCombatLog entries={encounter.combatLog} />
      </section>
      <section className="rounded-lg border border-card-line bg-night/90 p-5">
        <h3 className="font-display text-3xl font-semibold">Encounter notes</h3>
        <EncounterNoteEditor notes={encounter.notes ?? []} onChange={onNotesChange} onDraftChange={setDirty} />
      </section>
      {archiveError}
      <div className="flex justify-end">
        <button type="button" className={combatButton + ' border-gold-light text-gold-light'}
          aria-haspopup="dialog" onClick={() => confirmation.current?.showModal()}>
          New encounter
        </button>
      </div>
      <dialog ref={confirmation} aria-labelledby="new-encounter-title" aria-describedby="new-encounter-description"
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-card-line bg-night p-5 text-ivory shadow-2xl backdrop:bg-black/65">
        <h3 id="new-encounter-title" className="font-display text-3xl font-semibold">Start a new encounter?</h3>
        <p id="new-encounter-description" className="mt-2 text-sm text-muted">
          The party carries over with blank initiative scores. Add new monsters in setup.
        </p>
        {campaignId && dirty && <p className="mt-2 text-sm text-gold-light">Choose Keep encounter to finish or cancel your note.</p>}
        {campaignId && !dirty && !result && <p className="mt-2 text-sm text-muted">You can start once the latest changes reach Story Tracker.</p>}
        {archiveError}
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" className={combatButton + ' border-gold-light text-gold-light'}
            onClick={() => confirmation.current?.close()}>Keep encounter</button>
          <button type="button" className={combatButton} disabled={!canStartNew}
            onClick={startNew}>Start new encounter</button>
        </div>
      </dialog>
    </>
  )
}
