import type { GanttController } from '@/controller/GanttController.ts'
import type { TaskStore } from '@/core/TaskStore.ts'
import type { ITaskProperty, TaskPropertyValue } from '@/types/index.ts'

import { getPredecessorsText } from '@/predecessors/predecessors.ts'
import { getPropertyValues } from '@/properties/properties.ts'
import { getDeadlineDay, getLastDay } from '@/utils/date.ts'

export interface ExportedTask {
  rowNumber: number
  name: string
  /** 0 for a task without a parent */
  level: number
  /** A summary without subtasks has no dates */
  start?: Date
  /** The last day of the task */
  end?: Date
  /** In working days */
  duration?: number
  /** The last day for the end */
  deadline?: Date
  progress?: number
  /** Like "3, 5SS+2 days", with the row numbers of the tasks */
  predecessors: string
  /** In the order of the given properties */
  propertyValues: readonly (TaskPropertyValue | undefined)[]
}

/** Also includes the hidden tasks of collapsed summaries */
export function getExportedTasks(
  controller: GanttController,
  taskStore: TaskStore,
  properties: readonly ITaskProperty[]
): readonly ExportedTask[] {
  const calendar = controller.getCalendar()
  const valuesByProperty = properties.map((property) => getPropertyValues(taskStore, property))

  return taskStore.getAll().map((task) => {
    const dates = taskStore.getTaskDates(task.id)
    return {
      rowNumber: taskStore.getRowNumber(task.id),
      name: task.name,
      level: taskStore.getLevel(task.id),
      start: dates?.startDate,
      end: dates && getLastDay(dates),
      duration: dates && Number(calendar.getDuration(dates).toFixed(2)),
      deadline: task.deadline && getLastDay(getDeadlineDay(task.deadline)),
      progress: task.type === 'task' ? task.progress : undefined,
      predecessors: getPredecessorsText(controller, taskStore, task.id),
      propertyValues: valuesByProperty.map((values) => values.get(task.id)),
    }
  })
}
