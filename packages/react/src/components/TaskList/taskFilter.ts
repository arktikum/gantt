import type { CategoryId, GanttController, ITaskPredicate, ITaskProperty, TaskStore } from '@arktikum/gantt-core'

import { getToday, isLate, missesDeadline, sortNames } from '@arktikum/gantt-core'

/** A task has to match all of the conditions, and any of the values in a list */
export interface TaskFilter {
  isCritical?: boolean
  isNotFinished?: boolean
  /** Less is done than planned until today */
  isLate?: boolean
  missesDeadline?: boolean
  categoryIds?: readonly CategoryId[]
  /** The values of text and enum properties, by the id of the property */
  properties?: Readonly<Record<string, readonly string[]>>
}

/** Null if the filter has no conditions */
export function getFilterPredicate(
  filter: TaskFilter,
  controller: GanttController,
  taskStore: TaskStore
): ITaskPredicate | null {
  const { isCritical, isNotFinished, categoryIds = [], properties = {} } = filter
  const conditions: ITaskPredicate[] = []

  // Summaries would match without their subtasks, which the user is looking for
  if (isCritical && controller.isCriticalPathEnabled) {
    const criticalIds = controller.getCriticalTaskIds()
    conditions.push(({ id, type }) => type !== 'summary' && criticalIds.has(id))
  }
  if (isNotFinished) {
    conditions.push((task) => task.type === 'milestone' || (task.type === 'task' && !task.finished))
  }
  if (filter.isLate) {
    const calendar = controller.getCalendar()
    const today = getToday()
    conditions.push((task) => isLate(task, calendar, today))
  }
  if (filter.missesDeadline) {
    conditions.push((task) => missesDeadline(task, taskStore.getTaskDates(task.id)!))
  }
  if (categoryIds.length > 0) {
    conditions.push(({ categoryId }) => categoryId !== undefined && categoryIds.includes(categoryId))
  }
  for (const [id, values] of Object.entries(properties)) {
    if (values.length > 0) conditions.push((task) => values.includes(String(task.properties?.[id] ?? '')))
  }

  return conditions.length > 0 ? (task) => conditions.every((matches) => matches(task)) : null
}

export function getUsedValues(taskStore: TaskStore, property: ITaskProperty): readonly string[] {
  const values = new Set(taskStore.getAll().map(({ properties }) => String(properties?.[property.id] ?? '')))
  values.delete('')
  return sortNames(values, property.type === 'enum' ? property.options : undefined)
}

export function toggleValue<T>(values: readonly T[] = [], value: T): readonly T[] {
  return values.includes(value) ? values.filter((it) => it !== value) : [...values, value]
}
