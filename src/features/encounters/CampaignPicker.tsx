import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { combatButton, combatInput } from './combatStyles'
import type { Campaign } from './encounter'

export function CampaignPicker({ onSelect, buttonLabel = 'Load party' }: { onSelect: (id: string) => void; buttonLabel?: string }) {
  const [campaigns, setCampaigns] = useState<Campaign[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch('/api/campaigns', { signal: controller.signal })
        if (!response.ok) throw new Error('Campaigns unavailable')
        const result = await response.json()
        if (!controller.signal.aborted) setCampaigns(result)
      } catch {
        if (!controller.signal.aborted) setError(true)
      }
    }
    void load()
    return () => controller.abort()
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const id = new FormData(event.currentTarget).get('campaign')
    if (typeof id === 'string' && id) onSelect(id)
  }

  if (error) return <p className="mt-5 text-center text-sm text-muted" role="status">Couldn’t load campaigns. Refresh to try again.</p>
  if (!campaigns) return <p className="mt-5 text-center text-sm text-muted" role="status">Loading campaigns…</p>
  if (campaigns.length === 0) return <p className="mt-5 text-center text-sm text-muted">No saved campaigns yet.</p>

  return (
    <form className="mx-auto mt-6 flex max-w-lg flex-wrap items-end gap-2 rounded-lg border border-card-line bg-night/85 p-3" onSubmit={submit}>
      <label className="grid min-w-40 flex-1 gap-1 text-sm font-medium text-gold-light">Campaign
        <select className={combatInput + ' w-full'} name="campaign" defaultValue="" required>
          <option value="" disabled>Choose a campaign</option>
          {campaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}
        </select>
      </label>
      <button type="submit" className={combatButton}>{buttonLabel}</button>
    </form>
  )
}
