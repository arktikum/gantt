/**
 * Unique identifier for task categories
 */
export type CategoryId = string | number

export interface ITaskCategory {
  readonly id: CategoryId
  title: string
  color: string // hex color, e.g. '#8b5cf6'
}
