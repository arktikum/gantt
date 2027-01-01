import type { TaskId } from '@arktikum/gantt-core'

import { scheduleTasks } from '@arktikum/gantt-core'
import { useCallback } from 'react'

import { useGanttContext } from '@/context/GanttContext.tsx'

import { useErrorToast } from './useErrorToast.ts'

/** Returns a function that moves the tasks after the changed one, when auto-scheduling is on */
export function useAutoScheduling(): (taskId: TaskId) => void {
  const { controller, taskStore, autoScheduling } = useGanttContext()
  const withErrorToast = useErrorToast()

  return useCallback(
    (taskId) => {
      const schedule = () => (autoScheduling ? scheduleTasks(controller, taskStore, [taskId]) : [])
      const movedIds = withErrorToast(schedule) ?? []
      controller.extendTimelineToTasks([taskId, ...movedIds])
    },
    [controller, taskStore, autoScheduling, withErrorToast]
  )
}
