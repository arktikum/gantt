import type { ITaskInput } from '@arktikum/gantt-core'

import { TaskStore, toTaskInput } from '@arktikum/gantt-core'
import { useEffect, useMemo, useState } from 'react'

export interface Baseline {
  id: string
  name: string
  /** Unknown for an imported one */
  createdAt?: Date
  tasks: readonly ITaskInput[]
}

export interface UseBaselinesResult {
  baselines: readonly Baseline[]
  /** The tasks of all baselines, in the same order */
  stores: readonly TaskStore[]
  shown: Baseline | undefined
  /** The tasks of the shown baseline */
  shownStore: TaskStore | undefined
  show: (id: string) => void
  save: (name: string) => void
  remove: (id: string) => void
}

export function useBaselines(taskStore: TaskStore, importedBaselines: readonly Baseline[]): UseBaselinesResult {
  const [baselines, setBaselines] = useState(importedBaselines)
  const [shownId, setShownId] = useState('')
  const shownIndex = baselines.findIndex(({ id }) => id === shownId)

  useEffect(() => {
    setBaselines(importedBaselines)
    setShownId('')
  }, [taskStore, importedBaselines])

  const stores = useMemo(
    () =>
      baselines.map(({ tasks }) => {
        const store = new TaskStore()
        store.addMany(tasks)
        return store
      }),
    [baselines]
  )

  const save = (name: string) => {
    const baseline = {
      id: crypto.randomUUID(),
      name,
      createdAt: new Date(),
      tasks: taskStore.getAll().map(toTaskInput),
    }
    setBaselines((current) => [...current, baseline])
    setShownId(baseline.id)
  }

  const remove = (id: string) => setBaselines((current) => current.filter((it) => it.id !== id))

  return {
    baselines,
    stores,
    shown: baselines[shownIndex],
    shownStore: stores[shownIndex],
    show: setShownId,
    save,
    remove,
  }
}
