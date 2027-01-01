import type { ITaskInput } from '@arktikum/gantt-core'

import { TaskStore, toTaskInput } from '@arktikum/gantt-core'
import { useEffect, useMemo, useState } from 'react'

export interface Baseline {
  id: string
  name: string
  createdAt: Date
  tasks: readonly ITaskInput[]
}

export interface UseBaselinesResult {
  baselines: readonly Baseline[]
  shown: Baseline | undefined
  /** The tasks of the shown baseline */
  shownStore: TaskStore | undefined
  show: (id: string) => void
  save: (name: string) => void
  remove: (id: string) => void
}

export function useBaselines(taskStore: TaskStore): UseBaselinesResult {
  const [baselines, setBaselines] = useState<readonly Baseline[]>([])
  const [shownId, setShownId] = useState('')
  const shown = baselines.find(({ id }) => id === shownId)

  useEffect(() => setBaselines([]), [taskStore])

  const shownStore = useMemo(() => {
    if (!shown) return undefined
    const store = new TaskStore()
    store.addMany(shown.tasks)
    return store
  }, [shown])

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

  return { baselines, shown, shownStore, show: setShownId, save, remove }
}
