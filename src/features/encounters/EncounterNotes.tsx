import { ChevronLeft, ChevronRight, Pencil, Trash2 } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { EncounterCombatLog } from './EncounterCombatLog'
import type { CombatEvent, EncounterNote } from './encounter'
import { combatButton, combatInput } from './combatStyles'

export function EncounterNotes({ open, onOpenChange, notes, combatLog, onChange }: {
  combatLog?: CombatEvent[]
  open: boolean
  onOpenChange: (open: boolean) => void
  notes: EncounterNote[]
  onChange: (notes: EncounterNote[]) => void
}) {
  const toggle = useRef<HTMLButtonElement>(null)
  const Arrow = open ? ChevronRight : ChevronLeft
  return (
    <>
      <button ref={toggle} type="button"
        className="absolute top-24 right-0 z-20 grid size-8 place-items-center rounded-l-md border border-r-0 border-card-line bg-night text-gold-light hover:text-ivory focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold-light"
        aria-label={open ? 'Close notes' : 'Open notes'} aria-expanded={open} aria-controls="encounter-notes"
        onClick={() => onOpenChange(!open)}>
        <Arrow size={18} aria-hidden="true" />
      </button>
      <div className="encounter-notes-slot relative min-h-0 min-w-0 overflow-hidden">
        <aside id="encounter-notes" aria-labelledby="combat-notes-title" inert={!open}
          className="encounter-notes-panel overflow-y-auto overscroll-contain border-card-line bg-night py-5 pr-10 pl-5 text-ivory"
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return
            onOpenChange(false)
            toggle.current?.focus()
          }}>
          <h2 id="combat-notes-title" className="font-display text-3xl font-semibold">Notes</h2>
          <EncounterCombatLog entries={combatLog} live />
          <EncounterNoteEditor notes={notes} onChange={onChange} />
        </aside>
      </div>
    </>
  )
}

export function EncounterNoteEditor({ notes, onChange, onDraftChange }: {
  notes: EncounterNote[]
  onChange: (notes: EncounterNote[]) => void
  onDraftChange?: (dirty: boolean) => void
}) {
  const editorId = useId()
  const editor = useRef<HTMLTextAreaElement>(null)
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<string | null>(null)

  function reset() {
    setDraft('')
    onDraftChange?.(false)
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
    <>
      <ul className="mt-3 space-y-2">
        {notes.map((note, index) => (
          <li key={note.id} className="rounded-md border border-card-line/60 bg-black/20 p-2.5">
            <p className="whitespace-pre-wrap break-words text-sm">{note.text}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button className={combatButton} type="button" title="Edit note" aria-label={`Edit note ${index + 1}`}
                onClick={() => { setEditing(note.id); setDraft(note.text); onDraftChange?.(true); editor.current?.focus() }}>
                <Pencil size={16} aria-hidden="true" />
              </button>
              <button className={combatButton} type="button" title="Delete note" aria-label={`Delete note ${index + 1}`}
                onClick={() => {
                  onChange(notes.filter((item) => item.id !== note.id))
                  if (editing === note.id) reset()
                }}>
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <form onSubmit={save} className="mt-3 space-y-2">
        <label className="sr-only" htmlFor={editorId}>{editing ? 'Edit encounter note' : 'Encounter note'}</label>
        <textarea ref={editor} id={editorId} className={combatInput + ' w-full resize-y text-sm'} placeholder="Write an encounter note"
          maxLength={2000} rows={3} value={draft} onChange={(event) => { setDraft(event.target.value); onDraftChange?.(Boolean(editing || event.target.value.trim())) }} />
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={combatButton} disabled={!draft.trim()}>{editing ? 'Save note' : 'Add note'}</button>
          {(editing || draft.trim()) && <button type="button" className={combatButton} onClick={reset}>Cancel</button>}
        </div>
      </form>
    </>
  )
}
