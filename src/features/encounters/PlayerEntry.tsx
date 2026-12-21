import { useEffect, useRef } from 'react'
import type { FormEvent } from 'react'
import type { Combatant } from './encounter'
import { newCombatant } from './encounter'
import { combatButton, combatInput } from './combatStyles'

interface PlayerEntryProps {
  onAdd: (player: Combatant) => void
  onClose: () => void
}

export function PlayerEntry({ onAdd, onClose }: PlayerEntryProps) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const modal = dialog.current
    if (modal && !modal.open) modal.showModal()
  }, [])

  function addPlayer(event: FormEvent<HTMLFormElement>) {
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

    const player = newCombatant({
      id: 'player:' + crypto.randomUUID(),
      name,
      hp: stat('hp'),
      ac: stat('ac'),
      initiativeModifier: stat('modifier'),
    }, 1)
    onAdd({ ...player, kind: 'player' })
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="add-player-title"
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border border-card-line bg-night p-5 text-ivory shadow-2xl backdrop:bg-black/75 sm:p-8">
      <h2 id="add-player-title" className="font-display text-4xl font-semibold">Add player</h2>
      <form className="mt-4 space-y-4" onSubmit={addPlayer}>
        <label className="grid gap-1 text-sm text-muted">Character name
          <input autoFocus name="name" maxLength={100} pattern={'.*\\S.*'} required className={combatInput + ' w-full'} />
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
        <div className="flex justify-end gap-3">
          <button type="button" className={combatButton} onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit" className="rounded-md bg-gold-light px-4 py-2 text-sm font-bold text-night hover:bg-ivory">Add player</button>
        </div>
      </form>
    </dialog>
  )
}
