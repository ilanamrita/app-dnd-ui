import { Excalidraw, exportToCanvas, hashElementsVersion, serializeAsJSON } from '@excalidraw/excalidraw'
import type { ExcalidrawImperativeAPI, ExcalidrawInitialDataState } from '@excalidraw/excalidraw/types'
import { ArrowLeft, Save } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate, useOutletContext, useParams } from 'react-router'
import '@excalidraw/excalidraw/index.css'
import { combatButton, combatInput } from '../encounters/combatStyles'
import type { Campaign } from '../encounters/encounter'
import type { SessionContext } from '../../layouts/AppLayout'
import type { FlowchartDetail } from './flowcharts'

interface EditorData {
  detail: FlowchartDetail | null
  scene: ExcalidrawInitialDataState
  campaigns: Campaign[]
}

export default function FlowchartEditorPage() {
  const { profile } = useOutletContext<SessionContext>()
  const { id } = useParams()
  if (profile?.userType !== 'dm') return <Navigate to="/dashboard" replace />
  return <EditorLoader key={id ?? 'new'} id={id} />
}

function EditorLoader({ id }: { id?: string }) {
  const [data, setData] = useState<EditorData | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      try {
        const [campaigns, detail] = await Promise.all([
          getJson<Campaign[]>('/api/campaigns', signal),
          id ? getJson<FlowchartDetail>(`/api/flowcharts/${encodeURIComponent(id)}`, signal) : null,
        ])
        const scene = detail ? JSON.parse(detail.scene) as ExcalidrawInitialDataState : {}
        if (!signal.aborted) setData({ campaigns, detail, scene })
      } catch {
        if (!signal.aborted) setError('Couldn’t open this flowchart. Return to My Charts and try again.')
      }
    }
    void load()
    return () => controller.abort()
  }, [id])

  if (data) return <FlowchartEditor data={data} />
  return (
    <div className="mx-auto w-full max-w-[76rem] space-y-4 px-4 py-8 sm:px-10">
      <Link className={combatButton} to="/flowcharts"><ArrowLeft size={16} aria-hidden="true" />My Charts</Link>
      {error ? <p role="alert" className="text-red-200">{error}</p> : <p role="status">Opening whiteboard…</p>}
    </div>
  )
}

async function getJson<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(path, { signal })
  if (!response.ok) throw new Error('Could not load editor data')
  return response.json()
}

function FlowchartEditor({ data }: { data: EditorData }) {
  const navigate = useNavigate()
  const { campaigns, detail, scene } = data
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null)
  const [name, setName] = useState(detail?.board.name ?? '')
  const [campaignId, setCampaignId] = useState(detail?.board.campaignId ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const baseline = useRef({ name, campaignId, version: hashElementsVersion(scene.elements ?? []) })

  function hasUnsavedChanges() {
    const elements = api?.getSceneElements()
    return name !== baseline.current.name || campaignId !== baseline.current.campaignId ||
      (elements !== undefined && hashElementsVersion(elements) !== baseline.current.version)
  }

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      const elements = api?.getSceneElements()
      if (name === baseline.current.name && campaignId === baseline.current.campaignId &&
          (elements === undefined || hashElementsVersion(elements) === baseline.current.version)) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', beforeUnload)
    return () => window.removeEventListener('beforeunload', beforeUnload)
  }, [api, campaignId, name])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!api || !name.trim() || saving) return
    setSaving(true)
    setSaved(false)
    setError('')
    try {
      const elements = api.getSceneElements()
      const appState = api.getAppState()
      const files = api.getFiles()
      const sceneData = serializeAsJSON(elements, appState, files, 'local')
      if (sceneData.length > 2_000_000) {
        setError('This board is too large to save. Try removing a large image.')
        return
      }
      let thumbnail: string | null = null
      if (elements.length) {
        try {
          const canvas = await exportToCanvas({ elements, appState, files, maxWidthOrHeight: 320 })
          const preview = canvas.toDataURL('image/png')
          if (preview.length <= 250_000) thumbnail = preview
        } catch {
          // The flowchart remains saveable when a preview cannot be rendered.
        }
      }
      const response = await fetch(detail ? `/api/flowcharts/${encodeURIComponent(detail.board.id)}` : '/api/flowcharts', {
        method: detail ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), campaignId: campaignId || null, scene: sceneData, thumbnail }),
      })
      if (!response.ok) throw new Error('Could not save flowchart')
      const result: FlowchartDetail = await response.json()
      baseline.current = { name: result.board.name, campaignId, version: hashElementsVersion(elements) }
      setName(result.board.name)
      setSaved(true)
      if (!detail) navigate(`/flowcharts/${result.board.id}`, { replace: true })
    } catch {
      setError('Couldn’t save your flowchart. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[88rem] px-4 py-6 sm:px-8">
      <title>Whiteboard | Tales at the Table</title>
      <Link to="/flowcharts" className={combatButton} onClick={(event) => {
        if (hasUnsavedChanges() && !window.confirm('Leave this whiteboard without saving your changes?')) event.preventDefault()
      }}><ArrowLeft size={16} aria-hidden="true" />My Charts</Link>
      <section className="mt-4 overflow-hidden rounded-xl border border-card-line bg-night shadow-2xl">
        <form className="flex flex-wrap items-end gap-3 border-b border-card-line p-4" onSubmit={(event) => void save(event)}>
          <label className="grid min-w-36 flex-1 gap-1 text-sm text-muted">Chart name
            <input className={combatInput} maxLength={100} required value={name} disabled={saving}
              onChange={(event) => { setName(event.target.value); setSaved(false) }} />
          </label>
          <label className="grid gap-1 text-sm text-muted">Campaign
            <select aria-label="Campaign" className={combatInput} value={campaignId} disabled={saving} onChange={(event) => {
              setCampaignId(event.target.value); setSaved(false)
            }}>
              <option value="">Standalone</option>
              {campaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}
            </select>
          </label>
          <button type="submit" className={combatButton + ' border-gold-light text-gold-light'} disabled={saving || !api || !name.trim()}>
            <Save size={16} aria-hidden="true" />{saving ? 'Saving…' : 'Save chart'}
          </button>
          {saved && <p role="status" className="self-end pb-2 text-sm text-gold-light">Saved</p>}
          {error && <p role="alert" className="w-full text-sm text-red-200">{error}</p>}
        </form>
        <div className="relative h-[68dvh] min-h-96">
          <Excalidraw theme="dark" initialData={scene} excalidrawAPI={setApi} viewModeEnabled={saving}
            validateEmbeddable={false} onChange={(elements) => {
              if (hashElementsVersion(elements.filter((element) => !element.isDeleted)) !== baseline.current.version) setSaved(false)
            }} />
        </div>
      </section>
    </div>
  )
}
