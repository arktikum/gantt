import type { GanttController } from '@/controller/GanttController.ts'
import type { TaskStore } from '@/core/TaskStore.ts'
import type { IDependency, TaskId } from '@/types/index.ts'
import type { ITimeRange } from '@/types/time.ts'

import { ConstraintResolver } from '@/calculations/ConstraintResolver.ts'
import { GanttError } from '@/utils/GanttError.ts'

type GetDates = (taskId: TaskId) => ITimeRange | undefined

/**
 * Moves the given tasks and all the tasks after them that start earlier than their dependencies allow.
 * Tasks only move later, so the gaps between them stay.
 * Throws without moving anything if the dependencies make a circle, which is possible through a summary.
 */
export function scheduleTasks(
  controller: GanttController,
  taskStore: TaskStore,
  taskIds: readonly TaskId[]
): readonly TaskId[] {
  const newDates = getNewDates(controller, taskStore, taskIds)
  if (newDates.size > 0) {
    // The given tasks are updated even if they stay, so that the history joins this update with their last one
    const currentDates = taskIds.map((id) => [id, taskStore.getTaskDates(id)!] as const)
    controller.updateTasks(new Map([...currentDates, ...newDates]))
  }
  return [...newDates.keys()]
}

export function startsTooEarly(controller: GanttController, taskStore: TaskStore, taskId: TaskId): boolean {
  const dates = taskStore.getTaskDates(taskId)
  const dependencies = getStartDependencies(controller, taskStore, taskId)
  return dates !== undefined && getDelay(controller, dependencies, dates, (id) => taskStore.getTaskDates(id)) > 0
}

function getNewDates(
  controller: GanttController,
  taskStore: TaskStore,
  taskIds: readonly TaskId[]
): ReadonlyMap<TaskId, ITimeRange> {
  const calendar = controller.getCalendar()
  const newDates = new Map<TaskId, ITimeRange>()

  const getDates: GetDates = (id) => {
    const children = taskStore.get(id)?.type === 'summary' ? taskStore.getChildren(id) : []
    if (children.length > 0) return getUnion(children.map((childId) => getDates(childId)!))
    return newDates.get(id) ?? taskStore.getTaskDates(id)
  }

  for (const id of getSchedulingOrder(controller, taskStore, taskIds)) {
    const dependencies = getStartDependencies(controller, taskStore, id)
    if (dependencies.length === 0) continue

    // Subtasks of a summary move together and keep the gaps between them
    const tasks = getMovableTasks(taskStore, id).map((taskId) => ({ taskId, dates: getDates(taskId)! }))
    if (tasks.length === 0) continue

    const delay = getDelay(controller, dependencies, getUnion(tasks.map(({ dates }) => dates)), getDates)
    if (delay <= 0) continue

    for (const { taskId, dates } of tasks) {
      newDates.set(taskId, calendar.moveTo(dates, calendar.addWorkingTime(dates.startDate, delay)))
    }
  }

  return newDates
}

/** In milliseconds of working time */
function getDelay(
  controller: GanttController,
  dependencies: readonly IDependency[],
  dates: ITimeRange,
  getDates: GetDates
): number {
  const calendar = controller.getCalendar()
  const predecessorDates = new Map<TaskId, ITimeRange>()
  for (const { predecessorId } of dependencies) {
    const range = getDates(predecessorId)
    if (range) predecessorDates.set(predecessorId, calendar.toWorkingTime(range))
  }

  const { startDate, endDate } = calendar.toWorkingTime(dates)
  const duration = endDate.getTime() - startDate.getTime()
  const earliestStart = ConstraintResolver.calculateEarliestStart(dependencies, predecessorDates, duration)
  return earliestStart ? earliestStart.getTime() - startDate.getTime() : 0
}

/** A subtask can't start before its summary is allowed to, but only the whole summary has to finish in time */
function getStartDependencies(
  controller: GanttController,
  taskStore: TaskStore,
  taskId: TaskId
): readonly IDependency[] {
  const inherited = taskStore
    .ancestors(taskId)
    .flatMap((id) => controller.getPredecessors(id))
    .filter(({ type }) => type === 'FS' || type === 'SS')
  return [...controller.getPredecessors(taskId), ...inherited]
}

function getMovableTasks(taskStore: TaskStore, taskId: TaskId): readonly TaskId[] {
  const task = taskStore.get(taskId)
  if (task?.type === 'summary') {
    return taskStore.getChildren(taskId).flatMap((id) => getMovableTasks(taskStore, id))
  }

  // A task that has already started has a real start date
  const isStarted = task?.type === 'task' && (task.progress > 0 || task.finished)
  return !task || task.pinned || isStarted ? [] : [taskId]
}

/** Every task comes after all the tasks that it depends on, and a summary comes before its subtasks */
function getSchedulingOrder(
  controller: GanttController,
  taskStore: TaskStore,
  taskIds: readonly TaskId[]
): readonly TaskId[] {
  const visited = new Set<TaskId>()
  const finished = new Set<TaskId>()
  const stack = taskIds.map((id) => ({ id, isExpanded: false }))

  for (let item = stack.pop(); item; item = stack.pop()) {
    const { id, isExpanded } = item
    if (isExpanded) {
      finished.add(id)
    } else if (!visited.has(id)) {
      visited.add(id)
      stack.push({ id, isExpanded: true })
      for (const nextId of getNextTasks(controller, taskStore, id)) stack.push({ id: nextId, isExpanded: false })
    } else if (!finished.has(id)) {
      throw new GanttError(`The links of "${taskStore.get(id)?.name}" make a circle, so the tasks after it didn't move`)
    }
  }

  return [...finished].toReversed()
}

function getNextTasks(controller: GanttController, taskStore: TaskStore, taskId: TaskId): readonly TaskId[] {
  const successors = [taskId, ...taskStore.ancestors(taskId)].flatMap((id) => controller.getSuccessors(id))
  return [...taskStore.getChildren(taskId), ...successors.map(({ successorId }) => successorId)]
}

function getUnion(ranges: readonly ITimeRange[]): ITimeRange {
  const start = ranges.reduce((min, { startDate }) => Math.min(min, startDate.getTime()), Infinity)
  const end = ranges.reduce((max, { endDate }) => Math.max(max, endDate.getTime()), -Infinity)
  return { startDate: new Date(start), endDate: new Date(end) }
}
