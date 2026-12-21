import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Combatant, Monster } from './encounter'
import { newCombatant } from './encounter'
import { combatButton, combatInput } from './combatStyles'

interface PlayerEntryProps {
  onAdd: (player: Combatant) => void
  onClose: () => void
}

const endpoint = '/api/encounters/players'

export function PlayerEntry({ onAdd, onClose }: PlayerEntryProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [players, setPlayers] = useState<Monster[]>([])
  const [rosterStatus, setRosterStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const modal = dialog.current
    if (modal && !modal.open) modal.showModal()
    const controller = new AbortController()

    async function loadRoster() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal })
        if (!response.ok) throw new Error('Roster unavailable')
        const roster = await response.json()
        if (!Array.isArray(roster)) throw new Error('Unexpected roster response')
        if (!controller.signal.aborted) {
          setPlayers(roster)
          setRosterStatus('ready')
        }
      } catch {
        if (!controller.signal.aborted) setRosterStatus('error')
      }
    }

    void loadRoster()
    return () => controller.abort()
  }, [])

  function addFromRoster(player: Monster) {
    onAdd({ ...newCombatant({ ...player, id: 'player:' + player.id }, 1), kind: 'player' })
  }

  async function addPlayer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const name = String(fields.get('name') ?? '').trim()
    if (!name) return

    function stat(field: string) {
      const value = fields.get(field)
      if (typeof value !== 'string' || value === '') return null
      const number = Number(value)
      return Number.isSafeInteger(number) ? number : null
    }

    const character = { name, hp: stat('hp'), ac: stat('ac'), initiativeModifier: stat('modifier') }
    if (!fields.has('saveToRoster')) {
      addFromRoster({ ...character, id: crypto.randomUUID() })
      return
    }

    setSaving(true)
    setError('')
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(character),
      })
      if (response.status !== 201) throw new Error('Could not save player')
      addFromRoster(await response.json())
    } catch {
      setError('Couldn’t save this character. Try again, or uncheck Save to roster to add them once.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <dialog ref={dialog} onClose={onClose} onCancel={(event) => { if (saving) event.preventDefault() }} aria-labelledby="add-player-title"
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border border-card-line bg-night p-5 text-ivory shadow-2xl backdrop:bg-black/75 sm:p-8">
      <h2 id="add-player-title" className="font-display text-4xl font-semibold">Add player</h2>
      <section className="mt-4 border-b border-card-line/60 pb-4" aria-labelledby="player-roster-title">
        <h3 id="player-roster-title" className="text-sm font-semibold text-gold-light">Saved characters</h3>
        {rosterStatus === 'loading' && <p className="mt-2 text-sm text-muted" role="status">Loading roster…</p>}
        {rosterStatus === 'error' && <p className="mt-2 text-sm text-muted" role="status">Couldn’t load the roster. Reopen this picker to retry.</p>}
        {rosterStatus === 'ready' && players.length === 0 && <p className="mt-2 text-sm text-muted">No saved characters yet.</p>}
        {players.length > 0 && <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto">
          {players.map((player) => (
            <li key={player.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-card-line/60 px-3 py-2">
              <div className="min-w-0">
                <p className="break-words font-medium">{player.name}</p>
                <p className="text-xs text-muted">
                  HP {player.hp ?? '—'} · AC {player.ac ?? '—'} · Initiative {player.initiativeModifier ?? '—'}
                </p>
              </div>
              <button type="button" className={combatButton} aria-label={`Add ${player.name}`} disabled={saving}
                onClick={() => addFromRoster(player)}>Add</button>
            </li>
          ))}
        </ul>}
      </section>
      <h3 className="mt-4 text-sm font-semibold text-gold-light">New character</h3>
      <form className="mt-2 space-y-4" onSubmit={addPlayer}>
        <fieldset className="space-y-4" disabled={saving}>
          <label className="grid gap-1 text-sm text-muted">Character name
            <input name="name" maxLength={100} pattern={'.*\\S.*'} required className={combatInput + ' w-full'} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1 text-sm text-muted">Max HP
              <input name="hp" type="number" min="1" step="1" className={combatInput + ' w-full'} />
            </label>
            <label className="grid gap-1 text-sm text-muted">Armor class
              <input name="ac" type="number" min="0" step="1" className={combatInput + ' w-full'} />
            </label>
          </div>
          <label className="grid gap-1 text-sm text-muted">Initiative modifier
            <input name="modifier" type="number" step="1" className={combatInput + ' w-full'} />
          </label>
          <label className="flex items-center gap-2 text-sm text-muted">
            <input name="saveToRoster" type="checkbox" defaultChecked className="size-4 accent-gold-light" />Save to roster
          </label>
        </fieldset>
        {error && <p className="text-sm text-gold-light" role="alert">{error}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" className={combatButton} disabled={saving} onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit" disabled={saving} className="rounded-md bg-gold-light px-4 py-2 text-sm font-bold text-night hover:bg-ivory disabled:opacity-60">{saving ? 'Saving…' : 'Add player'}</button>
        </div>
      </form>
    </dialog>
  )
}
