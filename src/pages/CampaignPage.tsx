import { ArrowLeft, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useOutletContext } from 'react-router'
import createImage from '../assets/images/timeline.jpg'
import { SectionDivider } from '../components/SectionDivider'
import { combatButton, combatInput } from '../features/encounters/combatStyles'
import type { Campaign } from '../features/encounters/encounter'
import type { SessionContext } from '../layouts/AppLayout'
import { SectionPage } from './SectionPage'

interface SavedParty {
  id: string
  name: string
}

export function CampaignPage() {
  const { profile } = useOutletContext<SessionContext>()
  if (profile?.userType !== 'dm') return <SectionPage title="Create" image={createImage} icon={Plus} />
  return <CampaignWorkspace />
}

function CampaignWorkspace() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [parties, setParties] = useState<SavedParty[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [invites, setInvites] = useState<Record<string, string>>({})
  const [inviting, setInviting] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const responses = await Promise.all(['/api/campaigns', '/api/encounters/parties']
          .map((path) => fetch(path, { signal: controller.signal })))
        if (responses.some((response) => !response.ok)) throw new Error('Campaigns unavailable')
        const [campaigns, roster] = await Promise.all(responses.map((response) => response.json()))
        if (controller.signal.aborted) return
        setCampaigns(campaigns)
        setParties(roster)
        setStatus('ready')
      } catch {
        if (!controller.signal.aborted) setStatus('error')
      }
    }
    void load()
    return () => controller.abort()
  }, [])

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const name = String(values.get('name') ?? '').trim()
    if (!name) return

    setSaving(true)
    setMessage('')
    try {
      const response = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, partyId: values.get('partyId') }),
      })
      if (response.status === 400) {
        setMessage('Choose a saved party with at least one character still on the roster.')
        return
      }
      if (!response.ok) throw new Error('Could not create campaign')
      const campaign: Campaign = await response.json()
      setCampaigns((current) => [...current, campaign].sort((left, right) => left.name.localeCompare(right.name)))
      form.reset()
      setMessage(`${campaign.name} created.`)
    } catch {
      setMessage('Couldn’t create the campaign. Try again.')
    } finally {
      setSaving(false)
    }
  }

  async function showInvite(campaign: Campaign) {
    setInviting(campaign.id)
    setMessage('')
    try {
      const response = await fetch(`/api/campaigns/${encodeURIComponent(campaign.id)}/invite`, { method: 'POST' })
      if (!response.ok) throw new Error('Could not load invite')
      const { inviteCode } = await response.json()
      setInvites((current) => ({ ...current, [campaign.id]: inviteCode }))
    } catch {
      setMessage('Couldn’t load the invite code. Try again.')
    } finally {
      setInviting(null)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[70rem] px-4 py-7 sm:px-10 sm:py-10">
      <title>Campaigns | Tales at the Table</title>
      <Link className={combatButton} to="/dashboard"><ArrowLeft size={16} aria-hidden="true" />Back to dashboard</Link>
      <div className="mt-5 rounded-xl border border-card-line bg-night/90 p-5 sm:p-8">
        <SectionDivider />
        <h1 className="mt-3 text-center font-display text-5xl font-semibold sm:text-7xl">Campaigns</h1>
        {status === 'loading' && <p className="mt-4 text-center text-muted" role="status">Loading campaigns…</p>}
        {status === 'error' && <p className="mt-4 text-center text-muted" role="alert">Couldn’t load campaigns. Refresh to try again.</p>}
        {status === 'ready' && (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <section aria-labelledby="campaign-create-title" className="rounded-lg border border-card-line p-4">
              <h2 className="font-display text-3xl font-semibold" id="campaign-create-title">Create campaign</h2>
                <form className="mt-3 grid gap-3" onSubmit={create}>
                  <fieldset className="grid gap-3" disabled={saving}>
                    <label className="grid gap-1 text-sm text-muted">Campaign name
                      <input className={combatInput} name="name" maxLength={100} required />
                    </label>
                    <label className="grid gap-1 text-sm text-muted">Saved party (optional)
                      <select className={combatInput} name="partyId" defaultValue="">
                        <option value="">Invite players after creating</option>
                        {parties.map((party) => <option key={party.id} value={party.id}>{party.name}</option>)}
                      </select>
                    </label>
                    <button type="submit" className={combatButton + ' justify-self-start'}>{saving ? 'Creating…' : 'Create campaign'}</button>
                  </fieldset>
                </form>
              {message && <p className="mt-3 text-sm text-gold-light" role="status">{message}</p>}
            </section>
            <section aria-labelledby="campaign-list-title" className="min-w-0 rounded-lg border border-card-line p-4">
              <h2 className="font-display text-3xl font-semibold" id="campaign-list-title">Saved campaigns</h2>
              {campaigns.length === 0 && <p className="mt-3 text-sm text-muted">No campaigns yet.</p>}
              <ul className="mt-3 space-y-2">
                {campaigns.map((campaign) => (
                  <li className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-card-line/70 p-3" key={campaign.id}>
                    <div className="min-w-0">
                      <p className="break-words font-semibold">{campaign.name}</p>
                      <p className="text-sm text-muted">{campaign.partyName && campaign.partyName + ' · '}{campaign.playerCount} {campaign.playerCount === 1 ? 'player' : 'players'}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link className={combatButton} aria-label={`Set up encounter for ${campaign.name}`}
                        to={`/encounter-tracker?campaign=${encodeURIComponent(campaign.id)}`}>Set up encounter</Link>
                      <button className={combatButton} type="button" disabled={inviting !== null}
                        aria-label={`Invite players to ${campaign.name}`} onClick={() => void showInvite(campaign)}>
                        {inviting === campaign.id ? 'Loading code…' : 'Invite players'}
                      </button>
                    </div>
                    {invites[campaign.id] && (
                      <label className="grid w-full gap-1 text-sm text-muted">Share this invite code with your players
                        <input readOnly className={combatInput + ' w-full font-mono text-xs'} aria-label={`Invite code for ${campaign.name}`}
                          value={invites[campaign.id]} onFocus={(event) => event.currentTarget.select()} />
                      </label>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
