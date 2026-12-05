/**
 * Task type definitions for the Gantt chart library.
 * Following Interface Segregation Principle - each interface has a specific purpose.
 */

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
}

/**
 * Temporal properties for schedulable items
 */
export interface ITaskTemporal {
  startDate: Date
  endDate: Date
}

/**
 * Progress tracking capability
 */
export interface ITaskProgress {
  progress: number // 0-100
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
export interface ITaskStandard extends ITaskBase, ITaskTemporal, ITaskProgress, ITaskHierarchy {
  readonly type: 'task'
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
  readonly isVisible: boolean // false if ancestor is collapsed
  readonly isCollapsed: boolean
  readonly isCritical: boolean
  readonly isRelaxedCritical: boolean
  readonly isDelayed: boolean
  readonly layout: ITaskLayout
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
  parentId?: TaskId | null
}

export type ITaskUpdate = {
  name?: string
  startDate?: Date | string | number
  endDate?: Date | string | number
  duration?: number
  progress?: number
}
