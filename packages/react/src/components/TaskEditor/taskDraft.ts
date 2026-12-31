import type { CategoryId } from '@arktikum/gantt-core'

/** Fields changed in the editor and not applied to the task yet */
export interface TaskDraft {
  name?: string
  startDate?: Date
  endDate?: Date
  progress?: number
  categoryId?: CategoryId | null
}
