import type { IViewport, TaskId } from '@arktikum/evergantt-core'

import { useCallback, useEffect, useReducer } from 'react'

import { useGantt } from './useGantt.ts'

export interface UseViewportResult {
  viewport: IViewport
  setViewport: (viewport: Partial<IViewport>) => void
  scrollToTask: (taskId: TaskId) => boolean
  scrollToDate: (date: Date, alignment?: 'start' | 'center' | 'end') => void
  scrollToToday: () => void
}

/**
 * Subscribe to viewport changes and get viewport state with scroll actions
 */
export function useViewport(): UseViewportResult {
  const controller = useGantt()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)

  useEffect(() => {
    return controller.on('viewport:changed', forceUpdate)
  }, [controller])

  const setViewport = useCallback(
    (partial: Partial<IViewport>) => {
      controller.setViewport(partial)
    },
    [controller]
  )

  const scrollToTask = useCallback(
    (taskId: TaskId) => {
      return controller.scrollToTask(taskId)
    },
    [controller]
  )

  const scrollToDate = useCallback(
    (date: Date, alignment: 'start' | 'center' | 'end' = 'center') => {
      controller.scrollToDate(date, alignment)
    },
    [controller]
  )

  const scrollToToday = useCallback(() => {
    controller.scrollToToday()
  }, [controller])

  return {
    viewport: controller.viewport,
    setViewport,
    scrollToTask,
    scrollToDate,
    scrollToToday,
  }
}
