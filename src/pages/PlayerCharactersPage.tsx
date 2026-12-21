import { ArrowLeft } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useOutletContext } from 'react-router'
import { SectionDivider } from '../components/SectionDivider'
import { combatButton, combatInput } from '../features/encounters/combatStyles'
import type { Monster } from '../features/encounters/encounter'
import type { SessionContext } from '../layouts/AppLayout'

interface CampaignLink {
  id: string
  name: string
}

interface Character extends Monster {
  campaigns: CampaignLink[]
}

const endpoint = '/api/characters'

export function PlayerCharactersPage() {
  const { profile } = useOutletContext<SessionContext>()
  if (profile?.userType !== 'player') return <Navigate to="/dashboard" replace />
  return <CharacterWorkspace />
}

function CharacterWorkspace() {
  const [characters, setCharacters] = useState<Character[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [editing, setEditing] = useState<Character | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const nameInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) nameInput.current?.focus()
  }, [editing])

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal })
        if (!response.ok) throw new Error('Could not load characters')
        const rows = await response.json()
        if (controller.signal.aborted) return
        setCharacters(rows)
        setStatus('ready')
      } catch {
        if (!controller.signal.aborted) setStatus('error')
      }
    }
    void load()
    return () => controller.abort()
  }, [])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const name = String(values.get('name') ?? '').trim()
    if (!name) return

    function stat(key: string) {
      const value = values.get(key)
      return value === '' || value === null ? null : Number(value)
    }

    setPending(true)
    setMessage('')
    try {
      const response = await fetch(editing ? endpoint + '/' + encodeURIComponent(editing.id) : endpoint, {
        method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, hp: stat('hp'), ac: stat('ac'), initiativeModifier: stat('initiativeModifier') }),
      })
      if (!response.ok) throw new Error('Could not save character')
      const character: Character = await response.json()
      setCharacters((current) => (editing
        ? current.map((entry) => entry.id === character.id ? character : entry)
        : [...current, character]).sort((a, b) => a.name.localeCompare(b.name)))
      if (editing) setEditing(null)
      else form.reset()
      setMessage(`${character.name} ${editing ? 'updated' : 'created'}.`)
    } catch {
      setMessage(editing ? 'Couldn’t update the character. Try again.' : 'Couldn’t create the character. Check the stats and try again.')
    } finally {
      setPending(false)
    }
  }

  async function remove(character: Character) {
    setPending(true)
    setMessage('')
    try {
      const response = await fetch(endpoint + '/' + encodeURIComponent(character.id), { method: 'DELETE' })
      if (!response.ok && response.status !== 404) throw new Error('Could not delete character')
      setCharacters((current) => current.filter((entry) => entry.id !== character.id))
      if (editing?.id === character.id) setEditing(null)
      setConfirmDelete(null)
      setMessage(`${character.name} deleted.`)
    } catch {
      setMessage('Couldn’t delete the character. Try again.')
    } finally {
      setPending(false)
    }
  }

  async function join(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault()
    const form = event.currentTarget
    const code = String(new FormData(form).get('code') ?? '').trim()
    if (!code) return

    setPending(true)
    setMessage('')
    try {
      const response = await fetch(`${endpoint}/${encodeURIComponent(id)}/campaigns`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }),
      })
      if (response.status === 400 || response.status === 404) {
        setMessage('That invite code couldn’t be used. Check the code your DM shared.')
        return
      }
      if (!response.ok) throw new Error('Could not join campaign')
      const campaign: CampaignLink = await response.json()
      setCharacters((current) => current.map((character) => character.id === id && !character.campaigns.some((entry) => entry.id === campaign.id)
        ? { ...character, campaigns: [...character.campaigns, campaign] }
        : character))
      form.reset()
      setMessage(`Character linked to ${campaign.name}.`)
    } catch {
      setMessage('Couldn’t join the campaign. Try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[70rem] px-4 py-7 sm:px-10 sm:py-10">
      <title>My Characters | Tales at the Table</title>
      <Link className={combatButton} to="/dashboard"><ArrowLeft size={16} aria-hidden="true" />Back to dashboard</Link>
      <section className="mt-5 rounded-xl border border-card-line bg-night/90 p-5 sm:p-8">
        <SectionDivider />
        <h1 className="mt-3 text-center font-display text-5xl font-semibold sm:text-7xl">My Characters</h1>
        {status === 'loading' && <p className="mt-4 text-center text-muted" role="status">Loading characters…</p>}
        {status === 'error' && <p className="mt-4 text-center text-muted" role="alert">Couldn’t load your characters. Refresh to try again.</p>}
        {status === 'ready' && (
          <div className="mt-6 grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <section aria-labelledby="new-character-title" className="rounded-lg border border-card-line p-4">
              <h2 id="new-character-title" className="font-display text-3xl font-semibold">Create character</h2>
              <form key={editing?.id ?? 'new'} className="mt-3" onSubmit={save}>
                <fieldset className="grid gap-3" disabled={pending}>
                  <label className="grid gap-1 text-sm text-muted">Character name<input ref={nameInput} name="name" defaultValue={editing?.name ?? ''} maxLength={100} required className={combatInput} /></label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="grid gap-1 text-sm text-muted">Max HP<input name="hp" defaultValue={editing?.hp ?? ''} type="number" min="1" step="1" className={combatInput} /></label>
                    <label className="grid gap-1 text-sm text-muted">Armor class<input name="ac" defaultValue={editing?.ac ?? ''} type="number" min="0" step="1" className={combatInput} /></label>
                  </div>
                  <label className="grid gap-1 text-sm text-muted">Initiative modifier<input name="initiativeModifier" defaultValue={editing?.initiativeModifier ?? ''} type="number" step="1" className={combatInput} /></label>
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" className={combatButton}>{editing ? 'Save changes' : 'Create character'}</button>
                    {editing && <button type="button" className={combatButton} onClick={() => { setEditing(null); setMessage('') }}>Cancel edit</button>}
                  </div>
                </fieldset>
              </form>
            </section>
            <section aria-labelledby="characters-title" className="min-w-0 rounded-lg border border-card-line p-4">
              <h2 id="characters-title" className="font-display text-3xl font-semibold">Saved characters</h2>
              {characters.length === 0 && <p className="mt-3 text-sm text-muted">Create a character to join your DM’s campaign.</p>}
              <div className="mt-3 grid gap-3">
                {characters.map((character) => (
                  <article key={character.id} aria-label={character.name} className="min-w-0 rounded-md border border-card-line/70 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="min-w-0 break-words font-display text-2xl font-semibold">{character.name}</h3>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className={combatButton} aria-label={`Edit ${character.name}`} disabled={pending}
                          onClick={() => { setEditing(character); setConfirmDelete(null); setMessage('') }}>Edit</button>
                        <button type="button" className={combatButton} aria-label={`Delete ${character.name}`} disabled={pending}
                          onClick={() => { setConfirmDelete(character.id); setMessage('') }}>Delete</button>
                      </div>
                    </div>
                    {confirmDelete === character.id && (
                      <div className="mt-3 rounded-md border border-card-line p-2 text-sm">
                        <p>Delete {character.name} and remove them from future campaign encounters?</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button type="button" className={combatButton} disabled={pending} onClick={() => setConfirmDelete(null)}>Keep character</button>
                          <button type="button" className={combatButton} disabled={pending} onClick={() => void remove(character)}>Confirm deletion</button>
                        </div>
                      </div>
                    )}
                    <p className="mt-1 text-sm text-muted">HP {character.hp ?? '—'} · AC {character.ac ?? '—'} · Initiative {character.initiativeModifier ?? '—'}</p>
                    {character.campaigns.length > 0 && <ul className="mt-2 flex flex-wrap gap-2" aria-label="Joined campaigns">
                      {character.campaigns.map((campaign) => <li key={campaign.id} className="rounded border border-card-line px-2 py-1 text-xs text-gold-light">{campaign.name}</li>)}
                    </ul>}
                    <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(event) => void join(event, character.id)}>
                      <label className="grid min-w-40 flex-1 gap-1 text-sm text-muted">DM invite code
                        <input name="code" autoComplete="off" maxLength={50} required disabled={pending} className={combatInput} />
                      </label>
                      <button type="submit" disabled={pending} className={combatButton}>Join campaign</button>
                    </form>
                  </article>
                ))}
              </div>
            </section>
            {message && <p className="text-sm text-gold-light md:col-span-2" role="status">{message}</p>}
          </div>
        )}
      </section>
    </div>
  )
}
