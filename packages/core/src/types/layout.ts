/**
 * Layout type definitions.
 * Describes the visual positioning of tasks and dependencies.
 */

import type { DependencyId, DependencyType } from './dependency.ts'
import type { TaskId } from './task.ts'

/**
 * Task bar positioning
 */
export interface IBarLayout {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  /**
   * Width of the progress-filled portion
   */
  readonly progressWidth: number
}

/**
 * Task label positioning
 */
export interface ILabelLayout {
  readonly x: number
  readonly y: number
  readonly maxWidth: number
  readonly position: 'inside' | 'outside-right' | 'outside-left'
}

/**
 * Complete layout for a task row
 */
export interface ITaskLayout {
  readonly taskId: TaskId
  readonly bar: IBarLayout
  readonly label: ILabelLayout
  readonly y: number
}

/**
 * Point coordinates
 */
export interface IPoint {
  readonly x: number
  readonly y: number
}

/**
 * Dependency line path for rendering connections
 */
export interface IDependencyPath {
  readonly dependencyId: DependencyId
  readonly predecessorId: TaskId
  readonly successorId: TaskId
  readonly type: DependencyType
  /**
   * Path points for drawing the line
   * Typically: start -> corner(s) -> end
   */
  readonly points: readonly IPoint[]
  readonly isCritical: boolean
}
