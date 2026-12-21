import { useEffect, useRef, useState } from 'react'
import type { Monster } from './encounter'

interface MonsterPickerProps {
  onAdd: (monsters: Monster[]) => void
  onClose: () => void
}

export function MonsterPicker({ onAdd, onClose }: MonsterPickerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [monsters, setMonsters] = useState<Monster[]>([])
  const [quantities, setQuantities] = useState(() => new Map<string, string>())
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    dialog.current?.showModal()
    const controller = new AbortController()
    async function load() {
      try {
        const result = await fetch('/api/encounters/monsters', { signal: controller.signal })
        if (!result.ok) throw new Error('Monster catalog unavailable')
        const rows = await result.json()
        if (!Array.isArray(rows)) throw new Error('Unexpected monster catalog')
        if (!controller.signal.aborted) {
          setMonsters(rows)
          setStatus('ready')
        }
      } catch {
        if (!controller.signal.aborted) setStatus('error')
      }
    }
    void load()
    return () => controller.abort()
  }, [])

  const matches = monsters.filter((monster) => monster.name.toLowerCase().includes(search.trim().toLowerCase()))

  const selection = monsters.map((monster) => ({ monster, count: Number(quantities.get(monster.id) ?? 0) }))
  const validQuantities = selection.every(({ count }) => Number.isInteger(count) && count >= 0 && count <= 999)
  const total = validQuantities ? selection.reduce((sum, { count }) => sum + count, 0) : 0

  function setQuantity(id: string, value: string) {
    setQuantities((current) => new Map(current).set(id, value))
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="monster-picker-title"
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-xl border border-card-line bg-night p-5 text-ivory shadow-2xl backdrop:bg-black/75 sm:p-8">
      <h2 id="monster-picker-title" className="font-display text-4xl font-semibold">Select combatants</h2>
      <label htmlFor="monster-search" className="sr-only">Search monsters</label>
      <input id="monster-search" type="search" placeholder="Search monsters" value={search} onChange={(event) => setSearch(event.target.value)}
        className="my-4 w-full rounded-md border border-card-line bg-black/30 px-3 py-2" />
      {status === 'loading' && <p role="status" className="text-muted">Loading monsters…</p>}
      {status === 'error' && <p role="alert" className="text-muted">Could not load monsters. Close and reopen the picker to retry.</p>}
      {status === 'ready' && (matches.length > 0 ? (
        <div className="max-h-[45dvh] overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-night text-gold-light">
              <tr><th className="p-2" scope="col">Name</th><th className="p-2" scope="col">HP</th><th className="p-2" scope="col">AC</th><th className="p-2 text-center" scope="col">Add</th><th className="p-2 text-center" scope="col">Quantity</th></tr>
            </thead>
            <tbody>
              {matches.map((monster) => (
                <tr key={monster.id} className="border-t border-card-line/50">
                  <th className="p-2 font-medium" scope="row">{monster.name}</th>
                  <td className="p-2">{monster.hp ?? '—'}</td><td className="p-2">{monster.ac ?? '—'}</td>
                  <td className="p-2 text-center">
                    <input type="checkbox" className="size-4 accent-gold-light" aria-label={`Select ${monster.name}`}
                      checked={Number(quantities.get(monster.id)) > 0}
                      onChange={(event) => setQuantity(monster.id, event.target.checked ? '1' : '0')} />
                  </td>
                  <td className="p-2 text-center">
                    <input type="number" min="0" max="999" step="1" inputMode="numeric"
                      className="w-16 rounded-md border border-card-line bg-night px-1.5 py-1 text-center text-ivory"
                      aria-label={`Quantity for ${monster.name}`} value={quantities.get(monster.id) ?? '0'}
                      onFocus={(event) => event.target.select()}
                      onChange={(event) => setQuantity(monster.id, event.target.value)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="text-muted">{monsters.length ? 'No monsters match your search.' : 'The monster collection is empty.'}</p>)}
      {!validQuantities && <p className="mt-4 text-sm text-gold-light" role="alert">Enter quantities from 0 to 999 using whole numbers.</p>}
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" className="back-link rounded-md px-4 py-2 text-sm" onClick={() => dialog.current?.close()}>Cancel</button>
        <button type="button" className="rounded-md bg-gold-light px-4 py-2 text-sm font-bold text-night disabled:opacity-50"
          disabled={total === 0} onClick={() => onAdd(selection.flatMap(({ monster, count }) => Array.from({ length: count }, () => monster)))}>
          Done{total > 0 ? ` (${total})` : ''}
        </button>
      </div>
    </dialog>
  )
}
