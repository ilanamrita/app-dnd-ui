import { ArrowLeft, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router'
import createImage from '../assets/images/timeline.jpg'
import { SectionDivider } from '../components/SectionDivider'
import { CatalogForm } from '../features/create/CatalogForm'
import { CampaignHistory } from '../features/encounters/CampaignHistory'
import { RosterManager } from '../features/encounters/RosterManager'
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
  return <CreateWorkspace />
}

const tabs = [
  { id: 'campaign', label: 'Campaign' },
  { id: 'monster', label: 'Monster' },
  { id: 'item', label: 'Item' },
  { id: 'npc', label: 'NPC' },
] as const

function CreateWorkspace() {
  const [searchParams] = useSearchParams()
  const historyId = searchParams.get('history')
  const [active, setActive] = useState<(typeof tabs)[number]['id']>('campaign')
  const buttons = useRef<Array<HTMLButtonElement | null>>([])

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number
    switch (event.key) {
      case 'ArrowRight': next = (index + 1) % tabs.length; break
      case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break
      case 'Home': next = 0; break
      case 'End': next = tabs.length - 1; break
      default: return
    }
    event.preventDefault()
    setActive(tabs[next].id)
    buttons.current[next]?.focus()
  }

  return (
    <div className="mx-auto w-full max-w-[70rem] px-4 py-7 sm:px-10 sm:py-10">
      <title>Create | Tales at the Table</title>
      <Link className={combatButton} to="/dashboard"><ArrowLeft size={16} aria-hidden="true" />Back to dashboard</Link>
      <div className="mt-5 rounded-xl border border-card-line bg-night/90 p-4 sm:p-8">
        <SectionDivider />
        <h1 className="mt-3 text-center font-display text-5xl font-semibold sm:text-7xl">Create</h1>
        {historyId ? <CampaignHistory key={historyId} campaignId={historyId} /> : <>
          <div role="tablist" aria-label="Create an entry" className="mt-6 grid grid-cols-4 gap-1 border-b border-card-line sm:gap-3">
            {tabs.map(({ id, label }, index) => (
              <button key={id} ref={(button) => { buttons.current[index] = button }}
                type="button" role="tab" id={`create-tab-${id}`} aria-controls={`create-panel-${id}`}
                aria-selected={active === id} tabIndex={active === id ? 0 : -1}
                className="min-h-11 cursor-pointer rounded-t-md border-b-2 border-transparent px-1 text-sm font-semibold text-muted hover:text-ivory aria-selected:border-gold-light aria-selected:bg-gold/10 aria-selected:text-gold-light sm:px-3"
                onClick={() => setActive(id)} onKeyDown={(event) => moveTab(event, index)}>
                {label}
              </button>
            ))}
          </div>
          {tabs.map(({ id, label }) => (
            <div key={id} role="tabpanel" id={`create-panel-${id}`} aria-labelledby={`create-tab-${id}`} hidden={active !== id}>
              {id === 'campaign' ? <CampaignWorkspace /> : <CatalogForm kind={id} label={label} />}
            </div>
          ))}
        </>}
      </div>
    </div>
  )
}

function CampaignWorkspace() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [parties, setParties] = useState<SavedParty[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [invites, setInvites] = useState<Record<string, string>>({})
  const [inviting, setInviting] = useState<string | null>(null)
  const [rosterOpen, setRosterOpen] = useState(false)
  const [rosterVersion, setRosterVersion] = useState(0)
  const [campaignToDelete, setCampaignToDelete] = useState<Campaign | null>(null)
  const [deleting, setDeleting] = useState(false)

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
  }, [rosterVersion])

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

  async function deleteCampaign(campaign: Campaign) {
    setDeleting(true)
    setMessage('')
    try {
      const response = await fetch('/api/campaigns/' + encodeURIComponent(campaign.id), { method: 'DELETE' })
      if (!response.ok && response.status !== 404) throw new Error('Could not delete campaign')
      setCampaigns((current) => current.filter((entry) => entry.id !== campaign.id))
      setCampaignToDelete(null)
      setMessage(campaign.name + ' deleted.')
    } catch {
      setMessage('Couldn’t delete the campaign. Try again.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
        {status === 'loading' && <p className="mt-4 text-center text-muted" role="status">Loading campaigns…</p>}
        {status === 'error' && <p className="mt-4 text-center text-muted" role="alert">Couldn’t load campaigns. Refresh to try again.</p>}
        {status === 'ready' && (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <section aria-labelledby="campaign-create-title" className="rounded-lg border border-card-line p-4">
              <h2 className="font-display text-3xl font-semibold" id="campaign-create-title">Create campaign</h2>
              <button type="button" className={combatButton + ' mt-3'} aria-haspopup="dialog" onClick={() => setRosterOpen(true)}>Manage roster</button>
              {rosterOpen && <RosterManager onClose={() => { setRosterOpen(false); setRosterVersion((version) => version + 1) }} />}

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
                      <Link className={combatButton} to={`/create?history=${encodeURIComponent(campaign.id)}`}
                        aria-label={`View history for ${campaign.name}`}>History</Link>
                      <button className={combatButton} type="button" disabled={inviting !== null}
                        aria-label={`Invite players to ${campaign.name}`} onClick={() => void showInvite(campaign)}>
                        {inviting === campaign.id ? 'Loading code…' : 'Invite players'}
                      </button>
                      <button type="button" className={combatButton} aria-label={`Delete campaign ${campaign.name}`} disabled={deleting}
                        onClick={() => { setCampaignToDelete(campaign); setMessage('') }}>Delete</button>

                    </div>
                    {campaignToDelete?.id === campaign.id && (
                      <div className="w-full space-y-2 rounded-md border border-card-line p-2 text-sm">
                        <p>Delete {campaign.name}?</p>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" className={combatButton} disabled={deleting} onClick={() => setCampaignToDelete(null)}>Keep campaign</button>
                          <button type="button" className={combatButton} disabled={deleting} onClick={() => void deleteCampaign(campaign)}>Confirm campaign deletion</button>
                        </div>
                      </div>
                    )}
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
    </>
  )
}
