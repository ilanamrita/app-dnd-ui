import { useState } from 'react'
import type { FormEvent } from 'react'
import { combatButton, combatInput } from '../encounters/combatStyles'

export type CatalogKind = 'monster' | 'item' | 'npc'

export function CatalogForm({ kind, label }: { kind: CatalogKind; label: string }) {
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null)

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const name = String(fields.get('name') ?? '').trim()
    if (!name) {
      setFeedback({ text: 'Enter a name.', error: true })
      return
    }

    function number(field: string) {
      const value = fields.get(field)
      return value === '' || value === null ? null : Number(value)
    }

    setSaving(true)
    setFeedback(null)
    try {
      const response = await fetch('/api/create/' + kind, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description: fields.get('description'),
          type: fields.get('type'),
          ...(kind === 'monster' && { hp: number('hp'), ac: number('ac'), initiativeModifier: number('initiativeModifier') }),
        }),
      })
      if (!response.ok) throw new Error('Could not save entry')
      const entry: { name: string } = await response.json()
      form.reset()
      setFeedback({ text: entry.name + ' created.', error: false })
    } catch {
      setFeedback({ text: 'Couldn’t create this entry. Check your input and try again.', error: true })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="mx-auto mt-6 max-w-2xl rounded-lg border border-card-line p-4 sm:p-6" aria-labelledby={`create-${kind}-title`}>
      <h2 id={`create-${kind}-title`} className="font-display text-3xl font-semibold">Create {label}</h2>
      <form className="mt-4" onSubmit={create}>
        <fieldset className="grid gap-4" disabled={saving}>
          <label className="grid gap-1 text-sm text-muted">Name
            <input className={combatInput} name="name" maxLength={100} required />
          </label>
          {kind === 'monster' ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="grid gap-1 text-sm text-muted">Max HP
                <input className={combatInput} name="hp" type="number" min="1" step="1" required />
              </label>
              <label className="grid gap-1 text-sm text-muted">Armor class
                <input className={combatInput} name="ac" type="number" min="0" step="1" required />
              </label>
              <label className="grid gap-1 text-sm text-muted">Initiative modifier
                <input className={combatInput} name="initiativeModifier" type="number" step="1" />
              </label>
            </div>
          ) : (
            <label className="grid gap-1 text-sm text-muted">{kind === 'item' ? 'Item type' : 'Role'}
              <input className={combatInput} name="type" maxLength={100} />
            </label>
          )}
          <label className="grid gap-1 text-sm text-muted">Description
            <textarea className={combatInput + ' resize-y'} name="description" rows={4} maxLength={2000} />
          </label>
          <button type="submit" className={combatButton + ' justify-self-start'}>
            {saving ? 'Creating…' : 'Create ' + label}
          </button>
        </fieldset>
      </form>
      {feedback && <p className="mt-3 text-sm text-gold-light" role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
    </section>
  )
}
