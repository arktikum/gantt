import type { GanttController, ITaskComputed, Task, TaskStore } from '@arktikum/gantt-core'
import type { MsProject, MsProjectBaseline, MsProjectTask } from '@arktikum/ms-project-file'

import { getLastDay, toDay } from '@arktikum/gantt-core'

const MS_PER_DAY = 24 * 60 * 60 * 1000
const MINUTES_PER_DAY = 8 * 60
/** Microsoft Project has 11 places for baselines */
const MAX_BASELINES = 11

/** Times are replaced with the standard working day, from 8:00 to 17:00 */
export function toMsProject(
  controller: GanttController,
  taskStore: TaskStore,
  baselineStores: readonly TaskStore[],
  title: string
): MsProject {
  const tasks = taskStore.getAll().map((task) => toMsProjectTask(task, controller, taskStore, baselineStores))

  return {
    title,
    start: tasks.reduce<string | undefined>(
      (earliest, { start }) => (earliest === undefined || (start && start < earliest) ? start : earliest),
      undefined
    ),
    minutesPerDay: MINUTES_PER_DAY,
    tasks,
    dependencies: taskStore.getAll().flatMap(({ id }) =>
      controller.getPredecessors(id).map(({ predecessorId, type, lag }) => ({
        predecessorUid: taskStore.getRowNumber(predecessorId),
        successorUid: taskStore.getRowNumber(id),
        type,
        lag: { value: (lag / MS_PER_DAY) * MINUTES_PER_DAY, unit: 'minutes', elapsed: false },
      }))
    ),
    resources: [],
  }
}

function toMsProjectTask(
  task: Task,
  controller: GanttController,
  taskStore: TaskStore,
  baselineStores: readonly TaskStore[]
): MsProjectTask {
  const rowNumber = taskStore.getRowNumber(task.id)
  const dates = taskStore.getTaskDates(task.id)

  return {
    uid: rowNumber,
    id: rowNumber,
    parentUid: task.parentId === null ? null : taskStore.getRowNumber(task.parentId),
    name: task.name,
    type: task.type,
    isActive: true,
    // Otherwise, Microsoft Project would move the tasks. Dates of a summary always come from its subtasks.
    isManual: task.type !== 'summary',
    ...(dates && toWorkingHours(dates, task.type)),
    durationMinutes: dates && controller.getCalendar().getDuration(toWholeDays(dates)) * MINUTES_PER_DAY,
    constraint: { type: 'ASAP' },
    percentComplete: task.type === 'task' ? task.progress : 0,
    workMinutes: 0,
    priority: 500,
    assignments: [],
    baselines: baselineStores.slice(0, MAX_BASELINES).flatMap((store, number) => {
      const baselineDates = store.getTaskDates(task.id)
      return baselineDates ? [{ number, ...toWorkingHours(baselineDates, store.get(task.id)!.type) }] : []
    }),
  }
}

function toWorkingHours(
  dates: ITaskComputed['dates'],
  type: Task['type']
): Pick<MsProjectBaseline, 'finish' | 'start'> {
  const start = `${toDay(dates.startDate)}T08:00:00`
  return { start, finish: type === 'milestone' ? start : `${toDay(getLastDay(dates))}T17:00:00` }
}

function toWholeDays(dates: ITaskComputed['dates']): ITaskComputed['dates'] {
  if (dates.startDate.getTime() === dates.endDate.getTime()) {
    return dates
  }
  return {
    startDate: new Date(toDay(dates.startDate)),
    endDate: new Date(Date.parse(toDay(getLastDay(dates))) + MS_PER_DAY),
  }
}
