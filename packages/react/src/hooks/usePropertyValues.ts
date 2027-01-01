import type { ITaskProperty, TaskId, TaskPropertyValue, TaskStore } from '@arktikum/gantt-core'

import { getPropertyValues } from '@arktikum/gantt-core'
import { useEffect, useMemo, useReducer } from 'react'

import { useGantt, useTaskStore } from './useGantt.ts'

/** By the id of the property and then of the task */
export type PropertyValues = ReadonlyMap<string, ReadonlyMap<TaskId, TaskPropertyValue>>

/** The sums need all tasks, so they aren't calculated again while the user scrolls or drags */
export function usePropertyValues(properties: readonly ITaskProperty[]): PropertyValues {
  const controller = useGantt()
  const taskStore = useTaskStore()
  const [version, update] = useReducer((x: number) => x + 1, 0)

  useEffect(() => {
    const unsubscribes = [
      controller.on('tasks:added', update),
      controller.on('tasks:removed', update),
      controller.on('tasks:moved', update),
      controller.on('tasks:updated', ({ changes }) => {
        const isChanged = changes.some(
          ({ previous, current }) => previous.properties !== current.properties || previous.type !== current.type
        )
        if (isChanged) update()
      }),
    ]
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe())
  }, [controller])

  // eslint-disable-next-line react-hooks/exhaustive-deps -- the store is the same object after a change
  return useMemo(() => getAllPropertyValues(taskStore, properties), [taskStore, properties, version])
}

export function getAllPropertyValues(taskStore: TaskStore, properties: readonly ITaskProperty[]): PropertyValues {
  return new Map(properties.map((property) => [property.id, getPropertyValues(taskStore, property)]))
}
