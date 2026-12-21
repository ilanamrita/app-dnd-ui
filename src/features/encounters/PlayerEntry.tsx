import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Combatant, Monster } from './encounter'
import { newCombatant } from './encounter'
import { combatButton, combatInput } from './combatStyles'

interface PlayerEntryProps {
  onAdd: (players: Combatant[]) => void
  onClose: () => void
}

interface Party {
  id: string
  name: string
  playerIds: string[]
}

const endpoint = '/api/encounters/players'
const partyEndpoint = '/api/encounters/parties'

export function PlayerEntry({ onAdd, onClose }: PlayerEntryProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [players, setPlayers] = useState<Monster[]>([])
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [parties, setParties] = useState<Party[]>([])
  const [partyStatus, setPartyStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [partyName, setPartyName] = useState('')
  const [editingParty, setEditingParty] = useState<Party | null>(null)
  const [partyToDelete, setPartyToDelete] = useState<Party | null>(null)
  const partyNameInput = useRef<HTMLInputElement>(null)
  const selected = players.filter((player) => selectedIds.includes(player.id))
  const allSelected = players.length > 0 && selected.length === players.length
  const [rosterStatus, setRosterStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<Monster | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Monster | null>(null)
  const [notice, setNotice] = useState('')
  const nameInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const modal = dialog.current
    if (modal && !modal.open) modal.showModal()
    const controller = new AbortController()

    async function loadList<T>(url: string, setItems: (items: T[]) => void, setStatus: (value: 'ready' | 'error') => void) {
      try {
        const response = await fetch(url, { signal: controller.signal })
        if (!response.ok) throw new Error('List unavailable')
        const items = await response.json()
        if (!Array.isArray(items)) throw new Error('Unexpected list response')
        if (!controller.signal.aborted) {
          setItems(items)
          setStatus('ready')
        }
      } catch {
        if (!controller.signal.aborted) setStatus('error')
      }
    }

    void loadList(endpoint, setPlayers, setRosterStatus)
    void loadList(partyEndpoint, setParties, setPartyStatus)
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (editing) nameInput.current?.focus()
  }, [editing])

  useEffect(() => {
    if (editingParty) partyNameInput.current?.focus()
  }, [editingParty])

  function editParty(party: Party) {
    setEditingParty(party)
    setPartyToDelete(null)
    setPartyName(party.name)
    setSelectedIds(party.playerIds)
    setError('')
    setNotice('')
  }

  function resetPartyForm() {
    setEditingParty(null)
    setPartyName('')
    setSelectedIds([])
  }

  async function deleteParty(party: Party) {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch(partyEndpoint + '/' + encodeURIComponent(party.id), { method: 'DELETE' })
      if (!response.ok && response.status !== 404) throw new Error('Could not delete party')
      setParties((current) => current.filter((entry) => entry.id !== party.id))
      if (editingParty?.id === party.id) resetPartyForm()
      setPartyToDelete(null)
      setNotice(`${party.name} removed from saved parties.`)
    } catch {
      setError('Couldn’t delete this party. Try again.')
    } finally {
      setSaving(false)
    }
  }

  function edit(player: Monster) {
    setEditing(player)
    setConfirmDelete(null)
    setError('')
    setNotice('')
  }

  async function deletePlayer(player: Monster) {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch(endpoint + '/' + encodeURIComponent(player.id), { method: 'DELETE' })
      if (!response.ok && response.status !== 404) throw new Error('Could not delete player')
      setPlayers((current) => current.filter((entry) => entry.id !== player.id))
      setSelectedIds((current) => current.filter((id) => id !== player.id))
      if (editing?.id === player.id) setEditing(null)
      setConfirmDelete(null)
      setNotice(`${player.name} removed from the roster.`)
    } catch {
      setError('Couldn’t delete this character. Try again.')
    } finally {
      setSaving(false)
    }
  }

  function addFromRoster(characters: Monster[]) {
    onAdd(characters.map((player) => ({
      ...newCombatant({ ...player, id: 'player:' + player.id }, 1),
      kind: 'player',
    })))
  }

  async function saveParty(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = partyName.trim()
    if (!name || selected.length === 0) return

    setSaving(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch(editingParty ? partyEndpoint + '/' + encodeURIComponent(editingParty.id) : partyEndpoint, {
        method: editingParty ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, playerIds: selected.map((player) => player.id) }),
      })
      if (!response.ok) throw new Error('Could not save party')
      const party: Party = await response.json()
      setParties((current) => (editingParty
        ? current.map((entry) => entry.id === party.id ? party : entry)
        : [...current, party]).sort((left, right) => left.name.localeCompare(right.name)))
      if (editingParty) resetPartyForm()
      else setPartyName('')
      setNotice(editingParty ? `${party.name} updated.` : `${party.name} saved.`)
    } catch {
      setError('Couldn’t save this party. If its characters changed, reopen the roster and try again.')
    } finally {
      setSaving(false)
    }
  }

  async function submitPlayer(event: FormEvent<HTMLFormElement>) {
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
    if (!editing && !fields.has('saveToRoster')) {
      addFromRoster([{ ...character, id: crypto.randomUUID() }])
      return
    }

    setSaving(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch(editing ? endpoint + '/' + encodeURIComponent(editing.id) : endpoint, {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(character),
      })
      if (!response.ok) throw new Error('Could not save player')
      const player: Monster = await response.json()
      if (!editing) {
        addFromRoster([player])
        return
      }
      setPlayers((current) => current.map((entry) => entry.id === player.id ? player : entry)
        .sort((left, right) => left.name.localeCompare(right.name, undefined, { sensitivity: 'base' })))
      setEditing(null)
      setNotice(`${player.name} updated.`)
    } catch {
      setError(editing ? 'Couldn’t update this character. Try again.'
        : 'Couldn’t save this character. Try again, or uncheck Save to roster to add them once.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <dialog ref={dialog} onClose={onClose} onCancel={(event) => { if (saving) event.preventDefault() }} aria-labelledby="add-player-title"
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border border-card-line bg-night p-5 text-ivory shadow-2xl backdrop:bg-black/75 sm:p-8">
      <h2 id="add-player-title" className="font-display text-4xl font-semibold">Add player</h2>
      <section className="mt-4 border-b border-card-line/60 pb-4" aria-labelledby="saved-parties-title">
        <h3 id="saved-parties-title" className="text-sm font-semibold text-gold-light">Saved parties</h3>
        {partyStatus === 'loading' && <p className="mt-2 text-sm text-muted" role="status">Loading parties…</p>}
        {partyStatus === 'error' && <p className="mt-2 text-sm text-muted" role="status">Couldn’t load saved parties. Reopen the roster to retry.</p>}
        {partyStatus === 'ready' && parties.length === 0 && <p className="mt-2 text-sm text-muted">Select characters below to save a party.</p>}
        {parties.length > 0 && (
          <ul className="mt-2 max-h-40 space-y-2 overflow-y-auto">
            {parties.map((party) => {
              const members = players.filter((player) => party.playerIds.includes(player.id))
              const missing = party.playerIds.length - members.length
              return (
                <li key={party.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-card-line/60 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-medium">{party.name}</p>
                    {rosterStatus === 'ready' && <p className="mt-1 break-words text-xs text-muted">
                      {members.length > 0 ? members.map((member) => member.name).join(', ') : 'No saved characters available'}
                      {missing > 0 && ` · ${missing} removed from roster`}
                    </p>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={combatButton} aria-label={`Add party ${party.name}`}
                      disabled={saving || members.length === 0} onClick={() => addFromRoster(members)}>Add party</button>
                    <button type="button" className={combatButton} aria-label={`Edit party ${party.name}`}
                      disabled={saving || rosterStatus !== 'ready'} onClick={() => editParty(party)}>Edit</button>
                    <button type="button" className={combatButton} aria-label={`Delete party ${party.name}`}
                      disabled={saving} onClick={() => { setPartyToDelete(party); setError(''); setNotice('') }}>Delete</button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        {partyToDelete && <div className="mt-3 rounded-md border border-card-line p-3 text-sm">
          <p>Delete {partyToDelete.name}?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={combatButton} disabled={saving} onClick={() => setPartyToDelete(null)}>Keep party</button>
            <button type="button" className={combatButton} disabled={saving} onClick={() => deleteParty(partyToDelete)}>Confirm party deletion</button>
          </div>
        </div>}
      </section>
      <section className="mt-4 border-b border-card-line/60 pb-4" aria-labelledby="player-roster-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="player-roster-title" className="text-sm font-semibold text-gold-light">Saved characters</h3>
          {players.length > 0 && (
            <button type="button" className={combatButton} disabled={saving}
              onClick={() => setSelectedIds(allSelected ? [] : players.map((player) => player.id))}>
              {allSelected ? 'Deselect All' : 'Select All'}
            </button>
          )}
        </div>
        {rosterStatus === 'loading' && <p className="mt-2 text-sm text-muted" role="status">Loading roster…</p>}
        {rosterStatus === 'error' && <p className="mt-2 text-sm text-muted" role="status">Couldn’t load the roster. Reopen this picker to retry.</p>}
        {rosterStatus === 'ready' && players.length === 0 && <p className="mt-2 text-sm text-muted">No saved characters yet.</p>}
        {players.length > 0 && <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto">
          {players.map((player) => (
            <li key={player.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-card-line/60 px-3 py-2">
              <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2">
                <input type="checkbox" className="mt-1 size-4 shrink-0 accent-gold-light" aria-label={`Select ${player.name}`}
                  checked={selectedIds.includes(player.id)} disabled={saving} onChange={(event) => {
                    const checked = event.target.checked
                    setSelectedIds((current) => checked ? [...current, player.id] : current.filter((id) => id !== player.id))
                  }} />
                <span className="min-w-0">
                  <span className="block break-words font-medium">{player.name}</span>
                  <span className="block text-xs text-muted">
                    HP {player.hp ?? '—'} · AC {player.ac ?? '—'} · Initiative {player.initiativeModifier ?? '—'}
                  </span>
                </span>
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={combatButton} aria-label={`Add ${player.name}`} disabled={saving}
                  onClick={() => addFromRoster([player])}>Add</button>
                <button type="button" className={combatButton} aria-label={`Edit ${player.name}`} disabled={saving}
                  onClick={() => edit(player)}>Edit</button>
                <button type="button" className={combatButton} aria-label={`Delete ${player.name}`} disabled={saving}
                  onClick={() => { setConfirmDelete(player); setNotice(''); setError('') }}>Delete</button>
              </div>
            </li>
          ))}
        </ul>}
        {players.length > 0 && (
          <button type="button" className={combatButton + ' mt-3'} disabled={saving || selected.length === 0}
            onClick={() => addFromRoster(selected)}>
            Add selected{selected.length > 0 && ` (${selected.length})`}
          </button>
        )}
        {(selected.length > 0 || editingParty) && partyStatus === 'ready' && (
          <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={saveParty}>
            {editingParty && <p className="w-full text-sm text-gold-light">Editing {editingParty.name}. Use the roster checkboxes to change its members.</p>}
            <label className="grid min-w-40 flex-1 gap-1 text-sm text-muted">Party name
              <input ref={partyNameInput} className={combatInput + ' w-full'} value={partyName} maxLength={100} required disabled={saving}
                onChange={(event) => setPartyName(event.target.value)} />
            </label>
            <button type="submit" className={combatButton} disabled={saving || !partyName.trim() || selected.length === 0}>
              {editingParty ? 'Save party changes' : 'Save party'}
            </button>
            {editingParty && <button type="button" className={combatButton} disabled={saving} onClick={resetPartyForm}>Cancel party edit</button>}
          </form>
        )}
        {confirmDelete && <div className="mt-3 rounded-md border border-card-line p-3 text-sm">
          <p>Remove {confirmDelete.name} from the roster?</p>
          <div className="mt-2 flex gap-2">
            <button type="button" className={combatButton} disabled={saving} onClick={() => setConfirmDelete(null)}>Keep character</button>
            <button type="button" className={combatButton} disabled={saving}
              onClick={() => deletePlayer(confirmDelete)}>Confirm deletion</button>
          </div>
        </div>}
        {notice && <p className="mt-2 text-sm text-gold-light" role="status">{notice}</p>}
        {error && <p className="mt-2 text-sm text-gold-light" role="alert">{error}</p>}
      </section>
      <h3 className="mt-4 text-sm font-semibold text-gold-light">{editing ? `Edit ${editing.name}` : 'New character'}</h3>
      <form key={editing?.id ?? 'new'} className="mt-2 space-y-4" onSubmit={submitPlayer}>
        <fieldset className="space-y-4" disabled={saving}>
          <label className="grid gap-1 text-sm text-muted">Character name
            <input ref={nameInput} name="name" defaultValue={editing?.name ?? ''} maxLength={100} pattern={'.*\\S.*'} required className={combatInput + ' w-full'} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1 text-sm text-muted">Max HP
              <input name="hp" defaultValue={editing?.hp ?? ''} type="number" min="1" step="1" className={combatInput + ' w-full'} />
            </label>
            <label className="grid gap-1 text-sm text-muted">Armor class
              <input name="ac" defaultValue={editing?.ac ?? ''} type="number" min="0" step="1" className={combatInput + ' w-full'} />
            </label>
          </div>
          <label className="grid gap-1 text-sm text-muted">Initiative modifier
            <input name="modifier" defaultValue={editing?.initiativeModifier ?? ''} type="number" step="1" className={combatInput + ' w-full'} />
          </label>
          {!editing && <label className="flex items-center gap-2 text-sm text-muted">
            <input name="saveToRoster" type="checkbox" defaultChecked className="size-4 accent-gold-light" />Save to roster
          </label>}
        </fieldset>
        <div className="flex justify-end gap-3">
          <button type="button" className={combatButton} disabled={saving} onClick={() => {
            if (editing) { setEditing(null); setError('') }
            else dialog.current?.close()
          }}>{editing ? 'Cancel edit' : 'Cancel'}</button>
          <button type="submit" disabled={saving} className="rounded-md bg-gold-light px-4 py-2 text-sm font-bold text-night hover:bg-ivory disabled:opacity-60">{saving ? 'Saving…' : editing ? 'Save changes' : 'Add player'}</button>
        </div>
      </form>
    </dialog>
  )
}
