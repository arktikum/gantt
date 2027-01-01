import type { TaskStore } from '@/core/TaskStore.ts'
import type { ITaskProperty, TaskId, TaskPropertyValue, TaskType } from '@/types/index.ts'

/** Such a value comes from the subtasks and can't be changed */
export function isSum(property: ITaskProperty, type: TaskType): boolean {
  return type === 'summary' && property.type === 'number' && property.summary === 'sum'
}

/** The values of all tasks that have one, with the sums of summaries */
export function getPropertyValues(
  taskStore: TaskStore,
  property: ITaskProperty
): ReadonlyMap<TaskId, TaskPropertyValue> {
  const values = new Map<TaskId, TaskPropertyValue>()
  const sums = new Map<TaskId, number>()

  // Subtasks come after their summary, so in the reverse order its sum is complete when it's needed
  for (const { id, type, parentId, properties } of taskStore.getAll().toReversed()) {
    const value = isSum(property, type) ? sums.get(id) : properties?.[property.id]
    if (value === undefined) continue

    values.set(id, value)
    if (typeof value === 'number' && parentId !== null) {
      sums.set(parentId, (sums.get(parentId) ?? 0) + value)
    }
  }
  return values
}
