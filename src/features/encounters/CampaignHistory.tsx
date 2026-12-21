import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { EncounterCombatLog } from './EncounterCombatLog'
import { EncounterOutcome } from './EncounterOutcome'
import { combatButton } from './combatStyles'
import type { Encounter } from './encounter'

interface HistoryPage {
  campaignName: string
  entries: { _id: string; savedAt: string; encounter: Encounter }[]
  hasMore: boolean
}

export function CampaignHistory({ campaignId, backTo = '/create' }: { campaignId: string; backTo?: string }) {
  const [page, setPage] = useState<HistoryPage | null>(null)
  const [offset, setOffset] = useState(0)
  const [retry, setRetry] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch(`/api/campaigns/${encodeURIComponent(campaignId)}/encounters?offset=${offset}`,
          { signal: controller.signal })
        if (response.status === 404) {
          if (!controller.signal.aborted) setError('This campaign is no longer available.')
          return
        }
        if (!response.ok) throw new Error('Could not load history')
        const history: HistoryPage = await response.json()
        if (!controller.signal.aborted) setPage(history)
      } catch {
        if (!controller.signal.aborted) setError('Couldn’t load campaign history. Try again.')
      }
    }
    void load()
    return () => controller.abort()
  }, [campaignId, offset, retry])

  function goTo(nextOffset: number) {
    setPage(null)
    setError('')
    setOffset(nextOffset)
  }

  return (
    <section className="mt-6 space-y-4" aria-labelledby="history-title">
      <Link className={combatButton} to={backTo}>Back to campaigns</Link>
      <div>
        <h2 id="history-title" className="font-display text-4xl font-semibold">Campaign history</h2>
        {page && <p className="mt-1 text-gold-light">{page.campaignName}</p>}
      </div>
      {!page && !error && <p className="text-sm text-muted" role="status">Loading history…</p>}
      {error && (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-red-200" role="alert">{error}</p>
          <button type="button" className={combatButton} onClick={() => { setError(''); setRetry(retry + 1) }}>Retry</button>
        </div>
      )}
      {page?.entries.length === 0 && <p className="text-sm text-muted">No completed encounters saved yet.</p>}
      {page?.entries.map(({ _id, savedAt, encounter }) => (
        <details key={_id} className="rounded-md border border-card-line p-4">
          <summary className="cursor-pointer font-semibold">
            <span className="[overflow-wrap:anywhere]">{encounter.name?.trim() || 'Untitled encounter'}</span>
            <span className="ml-2 font-normal text-muted">· </span>
            <time className="font-normal text-muted" dateTime={savedAt}>{new Date(savedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time>
            <span className="ml-2 font-normal text-muted">· Round {encounter.round} · All monsters defeated</span>
          </summary>
          <EncounterOutcome encounter={encounter} />
          <EncounterCombatLog entries={encounter.combatLog} />
          <h3 className="mt-4 text-sm font-semibold text-gold-light">Encounter notes</h3>
          {encounter.notes?.length ? (
            <ul className="mt-2 space-y-2">
              {encounter.notes.map((note) => <li key={note.id} className="whitespace-pre-wrap break-words text-sm">{note.text}</li>)}
            </ul>
          ) : <p className="mt-2 text-sm text-muted">No notes.</p>}
        </details>
      ))}
      {page && (offset > 0 || page.hasMore) && (
        <div className="flex flex-wrap gap-2">
          {offset > 0 && <button type="button" className={combatButton} onClick={() => goTo(Math.max(0, offset - 10))}>Newer encounters</button>}
          {page.hasMore && <button type="button" className={combatButton} onClick={() => goTo(offset + page.entries.length)}>Older encounters</button>}
        </div>
      )}
    </section>
  )
}
