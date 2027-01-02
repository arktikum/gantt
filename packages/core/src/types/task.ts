/**
 * Task type definitions for the Gantt chart library.
 * Following Interface Segregation Principle - each interface has a specific purpose.
 */

import type { CategoryId } from '@/types/category.ts'
import type { ITaskPropertyValues } from '@/types/property.ts'

import { ITaskLayout } from '@/types/layout.ts'
import { ITimeRange } from '@/types/time.ts'

/**
 * Unique identifier for tasks
 */
export type TaskId = string | number

/**
 * Base properties every task must have
 */
export interface ITaskBase {
  readonly id: TaskId
  name: string
  categoryId?: CategoryId
  properties?: ITaskPropertyValues
  /** Exclusive like `endDate`: a task has to end on March 1 if its deadline is March 2 at 00:00 */
  deadline?: Date
}

/**
 * Hierarchical structure capability
 */
export interface ITaskHierarchy {
  parentId: TaskId | null
}

/**
 * Standard task with duration
 */
export interface ITaskStandard extends ITaskBase, ITaskHierarchy {
  readonly type: 'task'
  progress: number // 0-100
  finished: boolean
  /** Auto-scheduling never moves the task */
  pinned: boolean
  startDate: Date
  endDate: Date
}

/**
 * Summary/parent task that rolls up dates from children
 */
export interface ITaskSummary extends ITaskBase, ITaskHierarchy {
  readonly type: 'summary'
  // startDate and endDate computed from children
}

/**
 * Milestone - a point-in-time marker with no duration
 */
export interface ITaskMilestone extends ITaskBase {
  readonly type: 'milestone'
  date: Date
  pinned: boolean
  parentId: TaskId | null
}

/**
 * Union type for all task variants
 */
export type Task = ITaskStandard | ITaskSummary | ITaskMilestone

/**
 * Task type discriminator
 */
export type TaskType = Task['type']

/**
 * Read-only computed view of a task with all resolved properties
 */
export interface ITaskComputed {
  readonly id: TaskId
  readonly task: Task
  readonly children: readonly TaskId[]
  readonly dates: ITimeRange
  readonly level: number // hierarchy depth (0 = root)
  readonly rowIndex: number // visual row position
  readonly isVisible: boolean // false in a collapsed summary, or if the filter hides it
  readonly isCollapsed: boolean
  /** False for a summary that is visible only because of its subtasks */
  readonly matchesFilter: boolean
  readonly isCritical: boolean
  readonly isRelaxedCritical: boolean
  readonly isDelayed: boolean
  readonly missesDeadline: boolean
  /** Less is done than planned until today. Only for tasks, not for summaries and milestones. */
  readonly isLate: boolean
  /** In percents. Unknown for milestones, and for summaries without tasks. */
  readonly progress?: number
  /** In working days. Unknown without the critical path, and for summaries without links. */
  readonly slack?: number
  readonly layout: ITaskLayout
}

/**
 * Place of a task among its siblings, `afterId: null` means first
 */
export interface ITaskPosition {
  readonly parentId: TaskId | null
  readonly afterId: TaskId | null
}

/**
 * Input format for creating/updating tasks - flexible with defaults
 */
export interface ITaskInput {
  id?: TaskId
  name: string
  type?: TaskType
  startDate?: Date | string | number
  endDate?: Date | string | number
  duration?: number // alternative to endDate (in days)
  progress?: number
  finished?: boolean
  pinned?: boolean
  parentId?: TaskId | null
  categoryId?: CategoryId
  properties?: ITaskPropertyValues
  deadline?: Date | string | number
}

export interface ITaskInsertion {
  readonly input: ITaskInput
  /** Previous sibling, null to insert first */
  readonly afterId: TaskId | null
}

export type ITaskUpdate = {
  name?: string
  type?: TaskType
  startDate?: Date | string | number
  endDate?: Date | string | number
  duration?: number
  progress?: number
  finished?: boolean
  pinned?: boolean
  categoryId?: CategoryId | null // null clears the category
  properties?: ITaskPropertyValues | null // replaces all values, null clears them
  deadline?: Date | string | number | null // null clears the deadline
}
