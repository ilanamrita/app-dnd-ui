import { ArrowLeft, Copy, GitFork, Plus, Search, SquareCheck, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useOutletContext } from 'react-router'
import { combatButton, combatInput } from '../features/encounters/combatStyles'
import type { Flowchart, FlowchartDetail } from '../features/flowcharts/flowcharts'
import type { SessionContext } from '../layouts/AppLayout'

export function FlowchartsPage() {
  const { profile } = useOutletContext<SessionContext>()
  return profile?.userType === 'dm' ? <FlowchartGallery /> : <Navigate to="/dashboard" replace />
}

function FlowchartGallery() {
  const navigate = useNavigate()
  const [boards, setBoards] = useState<Flowchart[] | null>(null)
  const [error, setError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [duplicateError, setDuplicateError] = useState('')
  const [duplicating, setDuplicating] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('updated')
  const [campaignFilter, setCampaignFilter] = useState('all')
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [deleteIds, setDeleteIds] = useState<string[]>([])
  const [deleting, setDeleting] = useState(false)
  const confirmation = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/flowcharts', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Could not load flowcharts')
        return response.json()
      })
      .then((result: Flowchart[]) => { if (!controller.signal.aborted) setBoards(result) })
      .catch(() => { if (!controller.signal.aborted) setError('Couldn’t load your flowcharts. Refresh to try again.') })
    return () => controller.abort()
  }, [])

  const campaignNames = new Map<string, string>()
  for (const board of boards ?? []) {
    if (board.campaignId && board.campaignName) campaignNames.set(board.campaignId, board.campaignName)
  }
  const campaigns = [...campaignNames].sort(([, a], [, b]) => a.localeCompare(b))
  const search = query.trim().toLowerCase()
  const visible = boards?.filter((board) => {
    const matchesCampaign = campaignFilter === 'all' || (board.campaignId ?? 'standalone') === campaignFilter
    return matchesCampaign && board.name.toLowerCase().includes(search)
  })
    .sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name)
      return sort === 'created' ? b.createdAt - a.createdAt : b.updatedAt - a.updatedAt
    })

  function toggle(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }

  async function duplicate(boardId: string) {
    if (duplicating) return
    setDuplicating(boardId)
    setDuplicateError('')
    try {
      const original = await fetch(`/api/flowcharts/${encodeURIComponent(boardId)}`)
      if (!original.ok) throw new Error('Could not load the flowchart')
      const { board, scene }: FlowchartDetail = await original.json()
      const suffix = ' (copy)'
      const response = await fetch('/api/flowcharts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: board.name.slice(0, 100 - suffix.length).trimEnd() + suffix,
          campaignId: board.campaignId,
          scene,
          thumbnail: board.thumbnail,
        }),
      })
      if (!response.ok) throw new Error('Could not duplicate the flowchart')
      const copy: FlowchartDetail = await response.json()
      navigate(`/flowcharts/${encodeURIComponent(copy.board.id)}`)
    } catch {
      setDuplicateError('Couldn’t duplicate the flowchart. Try again.')
    } finally {
      setDuplicating(null)
    }
  }

  function confirmDelete(ids: string[]) {
    setDeleteIds(ids)
    setDeleteError('')
    confirmation.current?.showModal()
  }

  async function deleteConfirmed() {
    if (!deleteIds.length || deleting) return
    setDeleting(true)
    setDeleteError('')
    try {
      const response = await fetch('/api/flowcharts/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: deleteIds }),
      })
      if (!response.ok) throw new Error('Could not delete flowcharts')
      const remaining = boards?.filter((board) => !deleteIds.includes(board.id)) ?? []
      setBoards(remaining)
      if (campaignFilter !== 'all' && campaignFilter !== 'standalone' &&
          !remaining.some((board) => board.campaignId === campaignFilter)) setCampaignFilter('all')
      setSelected([])
      setSelecting(false)
      confirmation.current?.close()
    } catch {
      setDeleteError('Couldn’t delete those flowcharts. Try again.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[76rem] px-4 py-7 sm:px-10 sm:py-10">
      <title>My Charts | Tales at the Table</title>
      <Link className={combatButton} to="/dashboard"><ArrowLeft size={16} aria-hidden="true" />Back to dashboard</Link>
      <section className="mt-5 flex min-h-[65dvh] flex-col rounded-xl border border-card-line bg-night/95 shadow-2xl">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-card-line px-5 py-5 sm:px-8">
          <h1 className="font-display text-5xl font-semibold text-ivory sm:text-6xl">My Charts</h1>
          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 text-sm text-muted">Filter
              <select aria-label="Filter charts by campaign" className={combatInput + ' max-w-52'} value={campaignFilter}
                onChange={(event) => { setCampaignFilter(event.target.value); setSelected([]) }}>
                <option value="all">All charts</option>
                <option value="standalone">Standalone</option>
                {campaigns.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm text-muted">Sort
              <select aria-label="Sort" className={combatInput} value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="updated">Recently edited</option>
                <option value="name">Alphabetical</option>
                <option value="created">Date created</option>
              </select>
            </label>
          </div>
        </header>
        <div className="flex-1 px-5 py-6 sm:px-8">
          {!boards && !error && <p role="status" className="text-muted">Loading flowcharts…</p>}
          {error && <p role="alert" className="text-red-200">{error}</p>}
          {duplicateError && <p role="alert" className="mb-3 text-red-200">{duplicateError}</p>}
          {boards?.length === 0 && <p className="text-muted">Your saved flowcharts will appear here. Choose Add New to start a board.</p>}
          {Boolean(boards?.length) && visible?.length === 0 && <p className="text-muted">No matching flowcharts.</p>}
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visible?.map((board) => (
              <li key={board.id} className="relative min-w-0">
                {selecting ? (
                  <button type="button" aria-pressed={selected.includes(board.id)} onClick={() => toggle(board.id)}
                    className="block w-full overflow-hidden rounded-lg border border-card-line bg-black/30 text-left aria-pressed:border-gold-light">
                    <BoardPreview board={board} />
                    <span aria-hidden="true" className="absolute top-2 right-2 rounded border border-card-line bg-night px-2 py-1 text-gold-light">{selected.includes(board.id) ? '✓' : '○'}</span>
                  </button>
                ) : (
                  <>
                    <Link to={`/flowcharts/${board.id}`} className="block overflow-hidden rounded-lg border border-card-line bg-black/30 transition-colors hover:border-gold-light">
                      <BoardPreview board={board} />
                    </Link>
                    <div className="absolute top-2 right-2 flex gap-1">
                      <button type="button" className={combatButton + ' bg-night'}
                        title="Duplicate" aria-label={`Duplicate ${board.name}`} disabled={duplicating !== null}
                        aria-busy={duplicating === board.id} onClick={() => void duplicate(board.id)}>
                        <Copy size={16} aria-hidden="true" />
                      </button>
                      <button type="button" className={combatButton + ' bg-night text-red-200'}
                        title="Delete" aria-label={`Delete ${board.name}`} disabled={duplicating !== null}
                        onClick={() => confirmDelete([board.id])}>
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
        <footer className="flex flex-wrap items-center gap-3 border-t border-card-line bg-night px-5 py-4 sm:px-8">
          <Link to="/flowcharts/new" className={combatButton + ' border-gold-light text-gold-light'}><Plus size={16} aria-hidden="true" />Add New</Link>
          <button type="button" className={combatButton} aria-pressed={selecting} disabled={!boards?.length || duplicating !== null}
            onClick={() => { setSelecting(!selecting); setSelected([]) }}>
            {selecting ? <X size={16} aria-hidden="true" /> : <SquareCheck size={16} aria-hidden="true" />}
            {selecting ? 'Cancel selection' : 'Select'}
          </button>
          {selecting && (
            <button type="button" className={combatButton} disabled={!selected.length} onClick={() => confirmDelete(selected)}><Trash2 size={16} aria-hidden="true" />Delete selected ({selected.length})</button>
          )}
          <label className="ml-auto flex w-full items-center gap-2 text-muted sm:w-auto">
            <Search size={16} aria-hidden="true" />
            <span className="sr-only">Search flowcharts by name</span>
            <input type="search" placeholder="Search by name" className={combatInput + ' w-full'} value={query}
              onChange={(event) => setQuery(event.target.value)} />
          </label>
        </footer>
      </section>
      <dialog ref={confirmation} aria-labelledby="delete-flowcharts-title" onCancel={(event) => { if (deleting) event.preventDefault() }}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-card-line bg-night p-5 text-ivory backdrop:bg-black/65">
        <h2 id="delete-flowcharts-title" className="font-display text-3xl font-semibold">{deleteIds.length === 1
          ? `Delete ${boards?.find((board) => board.id === deleteIds[0])?.name ?? 'this flowchart'}?`
          : `Delete ${deleteIds.length} flowcharts?`}</h2>
        {deleteError && <p role="alert" className="mt-2 text-red-200">{deleteError}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className={combatButton} disabled={deleting} onClick={() => confirmation.current?.close()}>Keep flowcharts</button>
          <button type="button" className={combatButton + ' text-red-200'} disabled={deleting} onClick={() => void deleteConfirmed()}>
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </dialog>
    </div>
  )
}

function BoardPreview({ board }: { board: Flowchart }) {
  return (
    <>
      <span className="relative grid aspect-video w-full place-items-center overflow-hidden bg-black/25">
        {board.thumbnail
          ? <img src={board.thumbnail} alt="" loading="lazy" className="absolute inset-0 size-full object-contain" />
          : <GitFork size={28} className="text-gold/60" aria-hidden="true" />}
      </span>
      <span className="block p-3">
        <span className="block truncate font-semibold text-ivory" title={board.name}>{board.name}</span>
        <span className="block truncate text-xs text-muted" title={board.campaignName ?? undefined}>{board.campaignName ?? 'Standalone'}</span>
      </span>
    </>
  )
}
