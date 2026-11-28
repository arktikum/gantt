/**
 * Dependency type definitions.
 * Supports all 4 standard dependency types with lag/lead time.
 */

import { Branded } from '@/utils/branded.ts'

import type { TaskId } from './task.ts'

export type DependencyId = Branded<string, 'DependencyId'>
export const DependencyId = (id: string) => id as DependencyId

/**
 * Dependency types:
 * - FS: Finish-to-Start (default) - successor starts after predecessor finishes
 * - SS: Start-to-Start - successor starts when predecessor starts
 * - FF: Finish-to-Finish - successor finishes when predecessor finishes
 * - SF: Start-to-Finish - successor finishes when predecessor starts
 */
export type DependencyType = 'FS' | 'SS' | 'FF' | 'SF'

/**
 * Dependency definition
 */
export interface IDependency {
  readonly id: DependencyId
  readonly predecessorId: TaskId
  readonly successorId: TaskId
  readonly type: DependencyType
  /**
   * Lag time in milliseconds
   * Positive = delay after constraint
   * Negative = lead/overlap before constraint
   */
  readonly lag: number
}

/**
 * Input format for creating dependencies
 */
export interface IDependencyInput {
  id?: DependencyId
  predecessorId: TaskId
  successorId: TaskId
  type?: DependencyType // defaults to 'FS'
  lag?: number // defaults to 0, in days
}
