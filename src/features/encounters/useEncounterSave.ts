import { useEffect, useRef, useState } from 'react'
import { emptyEncounter, restoreEncounter } from './encounter'
import type { Encounter } from './encounter'

const endpoint = '/api/encounters/current'
type Status = 'loading' | 'load-error' | 'ready' | 'saving' | 'save-error' | 'conflict'

async function writeEncounter(encounter: Encounter, revision: number, signal?: AbortSignal) {
  const body = JSON.stringify({ revision, encounter })
  return fetch(endpoint, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: new Blob([body]).size <= 60_000,
    signal,
  })
}

function browserEncounter(key: string) {
  try {
    return restoreEncounter(JSON.parse(localStorage.getItem(key) ?? 'null'))
  } catch {
    return null
  }
}

export function useEncounterSave(legacyKey: string) {
  const [encounter, setEncounter] = useState(emptyEncounter)
  const [status, setStatus] = useState<Status>('loading')
  const [loadVersion, setLoadVersion] = useState(0)
  const saved = useRef(emptyEncounter)
  const revision = useRef(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    async function load() {
      try {
        let response = await fetch(endpoint, { signal })
        if (response.status === 404) {
          const legacy = browserEncounter(legacyKey)
          if (legacy && (legacy.combatants.length > 0 || legacy.notes?.length)) {
            const imported = await writeEncounter(legacy, 0, signal)
            if (imported.ok) {
              const { revision: nextRevision } = await imported.json()
              if (signal.aborted) return
              revision.current = nextRevision
              saved.current = legacy
              setEncounter(legacy)
              setStatus('ready')
              try { localStorage.removeItem(legacyKey) } catch { /* The MongoDB save is already available. */ }
              return
            }
            if (imported.status !== 409) throw new Error('Could not import browser encounter')
            response = await fetch(endpoint, { signal })
          } else {
            if (signal.aborted) return
            revision.current = 0
            saved.current = emptyEncounter
            setEncounter(emptyEncounter)
            setStatus('ready')
            return
          }
        }

        if (!response.ok) throw new Error('Could not load encounter')
        const result = await response.json()
        const restored = restoreEncounter(result.encounter)
        if (!restored || !Number.isSafeInteger(result.revision)) throw new Error('Invalid encounter save')
        if (signal.aborted) return
        revision.current = result.revision
        saved.current = restored
        setEncounter(restored)
        setStatus('ready')
      } catch {
        if (!signal.aborted) setStatus('load-error')
      }
    }

    void load()
    return () => controller.abort()
  }, [legacyKey, loadVersion])

  useEffect(() => {
    if (status !== 'ready' || encounter === saved.current) return

    setStatus('saving')
    async function save() {
      try {
        const response = await writeEncounter(encounter, revision.current)
        if (response.status === 409) {
          setStatus('conflict')
          return
        }
        if (!response.ok) throw new Error('Could not save encounter')
        const result = await response.json()
        revision.current = result.revision
        saved.current = encounter
        setStatus('ready')
      } catch {
        setStatus('save-error')
      }
    }

    void save()
  }, [encounter, status])

  return {
    encounter,
    setEncounter,
    status,
    savedRevision: encounter === saved.current && status === 'ready' ? revision.current : null,
    retry: () => setStatus('ready'),
    reload: () => {
      setStatus('loading')
      setLoadVersion((current) => current + 1)
    },
  }
}
