import type { IVirtualizedResult } from '@arktikum/gantt-core'

import { useEffect, useReducer } from 'react'

import { useGantt } from './useGantt.ts'

const EVENTS = [
  'viewport:changed',
  'collapse:changed',
  'tasks:added',
  'tasks:removed',
  'tasks:updated',
  'timeline:changed',
  'tasks:moved',
  'filter:changed',
] as const

/**
 * Subscribe to layout/virtualization changes and get the current IVirtualizedResult
 */
export function useLayout(): IVirtualizedResult {
  const controller = useGantt()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)

  useEffect(() => {
    const unsubscribes = EVENTS.map((event) => controller.on(event, forceUpdate))
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe())
  }, [controller])

  return controller.getLayout()
}
