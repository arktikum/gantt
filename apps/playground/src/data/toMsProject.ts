import type { GanttController, Task, TaskStore } from '@arktikum/gantt-core'
import type { MsProject, MsProjectTask } from '@arktikum/ms-project-file'

import type { ProjectCalendar } from './workingTime.ts'

import { WorkingTime } from './workingTime.ts'

const MS_PER_DAY = 24 * 60 * 60 * 1000
/** Microsoft Project has 11 places for baselines */
const MAX_BASELINES = 11

export function toMsProject(
  controller: GanttController,
  taskStore: TaskStore,
  baselineStores: readonly TaskStore[],
  { calendar, minutesPerDay }: ProjectCalendar,
  title: string
): MsProject {
  const workingTime = new WorkingTime({ calendar, minutesPerDay })
  const tasks = taskStore
    .getAll()
    .map((task) => toMsProjectTask(task, controller, taskStore, baselineStores, workingTime))

  return {
    title,
    start: tasks.reduce<string | undefined>(
      (earliest, { start }) => (earliest === undefined || (start && start < earliest) ? start : earliest),
      undefined
    ),
    minutesPerDay,
    calendar,
    tasks,
    dependencies: taskStore.getAll().flatMap(({ id }) =>
      controller.getPredecessors(id).map(({ predecessorId, type, lag }) => ({
        predecessorUid: taskStore.getRowNumber(predecessorId),
        successorUid: taskStore.getRowNumber(id),
        type,
        lag: { value: (lag / MS_PER_DAY) * minutesPerDay, unit: 'minutes', elapsed: false },
      }))
    ),
    resources: [],
  }
}

function toMsProjectTask(
  task: Task,
  controller: GanttController,
  taskStore: TaskStore,
  baselineStores: readonly TaskStore[],
  workingTime: WorkingTime
): MsProjectTask {
  const rowNumber = taskStore.getRowNumber(task.id)
  const taskDates = taskStore.getTaskDates(task.id)
  const dates = taskDates && workingTime.toProjectDates(taskDates)

  return {
    uid: rowNumber,
    id: rowNumber,
    parentUid: task.parentId === null ? null : taskStore.getRowNumber(task.parentId),
    name: task.name,
    type: task.type,
    isActive: true,
    // Otherwise, Microsoft Project would move the tasks. Dates of a summary always come from its subtasks.
    isManual: task.type !== 'summary',
    ...dates,
    durationMinutes: dates && workingTime.getDuration(dates),
    constraint: { type: 'ASAP' },
    deadline: task.deadline && workingTime.toProjectDeadline(task.deadline),
    percentComplete: controller.getProgress(task.id) ?? 0,
    workMinutes: 0,
    priority: 500,
    assignments: [],
    baselines: baselineStores.slice(0, MAX_BASELINES).flatMap((store, number) => {
      const baselineDates = store.getTaskDates(task.id)
      return baselineDates ? [{ number, ...workingTime.toProjectDates(baselineDates) }] : []
    }),
  }
}
