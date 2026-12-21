import { useState } from 'react'
import type { FormEvent } from 'react'
import type { EncounterNote } from './encounter'
import { combatButton, combatInput } from './combatStyles'

export function EncounterNotes({ notes, onChange }: {
  notes: EncounterNote[]
  onChange: (notes: EncounterNote[]) => void
}) {
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<string | null>(null)

  function reset() {
    setDraft('')
    setEditing(null)
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    onChange(editing
      ? notes.map((note) => note.id === editing ? { ...note, text } : note)
      : [...notes, { id: crypto.randomUUID(), text }])
    reset()
  }

  return (
    <aside aria-labelledby="combat-notes-title" className="min-w-0 rounded-lg border border-card-line bg-night/90 p-4">
      <h2 id="combat-notes-title" className="font-display text-3xl font-semibold">Notes</h2>
      <ul className="mt-3 space-y-2">
        {notes.map((note, index) => (
          <li key={note.id} className="rounded-md border border-card-line/60 bg-black/20 p-2.5">
            <p className="whitespace-pre-wrap break-words text-sm">{note.text}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button className={combatButton} type="button" aria-label={`Edit note ${index + 1}`}
                onClick={() => { setEditing(note.id); setDraft(note.text) }}>Edit</button>
              <button className={combatButton} type="button" aria-label={`Delete note ${index + 1}`}
                onClick={() => {
                  onChange(notes.filter((item) => item.id !== note.id))
                  if (editing === note.id) reset()
                }}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
      <form onSubmit={save} className="mt-3 space-y-2">
        <label className="sr-only" htmlFor="encounter-note">{editing ? 'Edit encounter note' : 'Encounter note'}</label>
        <textarea id="encounter-note" className={combatInput + ' w-full resize-y text-sm'} placeholder="Write an encounter note"
          maxLength={2000} rows={3} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={combatButton} disabled={!draft.trim()}>{editing ? 'Save note' : 'Add note'}</button>
          {editing && <button type="button" className={combatButton} onClick={reset}>Cancel</button>}
        </div>
      </form>
    </aside>
  )
}
