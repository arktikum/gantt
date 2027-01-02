/**
 * Event type definitions.
 * Provides typed pub/sub for all state changes.
 */

import type { IDependency, DependencyId } from './dependency.ts'
import type { ITaskPosition, Task, TaskId } from './task.ts'
import type { ITimelineConfig } from './timeline.ts'
import type { IViewport } from './viewport.ts'

export interface ITaskChange {
  readonly previous: Task
  readonly current: Task
}

export interface IRemovedTask {
  readonly task: Task
  /** Previous sibling, null if the task was the first one */
  readonly afterId: TaskId | null
}

/**
 * Event payload map - maps event types to their payloads
 */
export interface IGanttEventMap {
  'tasks:added': {
    readonly tasks: readonly Task[]
    /** Previous sibling for each of `tasks`, null when inserted first. Omitted when tasks were appended */
    readonly afterIds?: readonly (TaskId | null)[]
  }
  'tasks:updated': {
    readonly changes: readonly ITaskChange[]
  }
  'tasks:removed': {
    readonly taskIds: readonly TaskId[]
    /** Removed tasks including descendants, in tree order (parents before children) */
    readonly tasks: readonly IRemovedTask[]
    /** Dependencies removed together with the tasks */
    readonly dependencies: readonly IDependency[]
  }
  'tasks:moved': {
    readonly taskId: TaskId
    readonly from: ITaskPosition
    readonly to: ITaskPosition
  }
  'dependencies:added': {
    readonly dependencies: readonly IDependency[]
  }
  'dependencies:removed': {
    readonly dependencyIds: readonly DependencyId[]
    readonly dependencies: readonly IDependency[]
  }
  'filter:changed': {}
  /** Everything changed until `batch:finished` is one step in the history */
  'batch:started': {}
  'batch:finished': {}
  'viewport:changed': {
    readonly viewport: IViewport
    readonly previousViewport: IViewport
  }
  'timeline:changed': {
    readonly config: ITimelineConfig
  }
  'layout:computed': {}
  'collapse:changed': {
    readonly taskId: TaskId
    readonly isCollapsed: boolean
  }
  'selection:changed': {}
  'dependencySelection:changed': {
    readonly dependencyId: DependencyId | null
  }
  'editing:started': {
    readonly taskId: TaskId
  }
  'editing:stopped': {
    readonly taskId: TaskId | null
  }
  'visibleTasks:changed': {}
  'visibleDependencies:changed': {}
}

/**
 * Unsubscribe function returned from event subscription
 */
export type Unsubscribe = () => void

/**
 * Event emitter interface
 */
export interface IEventEmitter<TEventMap> {
  on<K extends keyof TEventMap>(event: K, handler: (payload: TEventMap[K]) => void): Unsubscribe
  off<K extends keyof TEventMap>(event: K, handler: (payload: TEventMap[K]) => void): void
  emit<K extends keyof TEventMap>(event: K, payload: TEventMap[K]): void
  once<K extends keyof TEventMap>(event: K, handler: (payload: TEventMap[K]) => void): Unsubscribe
}
