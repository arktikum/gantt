import type { TaskId } from '@arktikum/gantt-core'

import { scheduleTasks } from '@arktikum/gantt-core'
import { useCallback } from 'react'

import { useGanttContext } from '@/context/GanttContext.tsx'

/** Returns a function that moves the tasks after the changed one, when auto-scheduling is on */
export function useAutoScheduling(): (taskId: TaskId) => void {
  const { controller, taskStore, autoScheduling } = useGanttContext()

  // TODO: show a notification when `scheduleTasks` throws because of a circle
  return useCallback(
    (taskId) => {
      const movedIds = autoScheduling ? scheduleTasks(controller, taskStore, [taskId]) : []
      controller.extendTimelineToTasks([taskId, ...movedIds])
    },
    [controller, taskStore, autoScheduling]
  )
}
