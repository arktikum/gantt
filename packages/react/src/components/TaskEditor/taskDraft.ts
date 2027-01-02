import type { CategoryId, ITaskPropertyValues, TaskType } from '@arktikum/gantt-core'

/** Fields changed in the editor and not applied to the task yet */
export interface TaskDraft {
  name?: string
  type?: TaskType
  startDate?: Date
  endDate?: Date
  progress?: number
  categoryId?: CategoryId | null
  properties?: ITaskPropertyValues
  deadline?: Date | null
}
