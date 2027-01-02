import type { TaskId } from '@arktikum/gantt-core'

import { useCallback, useLayoutEffect, useReducer } from 'react'

import { useGantt } from './useGantt.ts'

export interface UseSelectionResult {
  selectedTaskIds: ReadonlySet<TaskId>
  selectTask: (taskId: TaskId, multiSelect?: boolean) => void
  selectRange: (taskId: TaskId) => void
  deselectTask: (taskId: TaskId) => void
  clearSelection: () => void
}

/**
 * Subscribe to selection changes and get selection state with actions.
 */
export function useSelection(): UseSelectionResult {
  const controller = useGantt()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)

  // Before the effects of other components, because they may change the value
  useLayoutEffect(() => {
    return controller.on('selection:changed', forceUpdate)
  }, [controller])

  const selectTask = useCallback(
    (taskId: TaskId, multiSelect = false) => {
      controller.selectTask(taskId, multiSelect)
    },
    [controller]
  )

  const selectRange = useCallback(
    (taskId: TaskId) => {
      controller.selectTaskRange(taskId)
    },
    [controller]
  )

  const deselectTask = useCallback(
    (taskId: TaskId) => {
      controller.deselectTask(taskId)
    },
    [controller]
  )

  const clearSelection = useCallback(() => {
    controller.clearSelection()
  }, [controller])

  return {
    selectedTaskIds: controller.getSelectedTaskIds(),
    selectTask,
    selectRange,
    deselectTask,
    clearSelection,
  }
}
