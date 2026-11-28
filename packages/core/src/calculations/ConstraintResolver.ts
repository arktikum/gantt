/**
 * ConstraintResolver - Single responsibility: Dependency constraint date calculation
 *
 * Calculates constraint dates based on dependency type and lag.
 * Supports all 4 dependency types: FS, SS, FF, SF.
 */

import type { IDependency, TaskId } from '@/types/index.ts'
import type { ITimeRange } from '@/types/time.ts'

export interface IConstraintResult {
  /**
   * The earliest date the successor can start/end based on this dependency
   */
  readonly constraintDate: Date
  /**
   * Which end of the successor this constraint applies to
   */
  readonly constraintType: 'start' | 'end'
}

export class ConstraintResolver {
  static calculateConstraint(dependency: IDependency, predecessorDates: ITimeRange): IConstraintResult {
    const { type, lag } = dependency

    switch (type) {
      case 'FS':
        // Finish-to-Start: Successor starts after predecessor finishes
        return {
          constraintDate: new Date(predecessorDates.endDate.getTime() + lag),
          constraintType: 'start',
        }

      case 'SS':
        // Start-to-Start: Successor starts when predecessor starts
        return {
          constraintDate: new Date(predecessorDates.startDate.getTime() + lag),
          constraintType: 'start',
        }

      case 'FF':
        // Finish-to-Finish: Successor finishes when predecessor finishes
        return {
          constraintDate: new Date(predecessorDates.endDate.getTime() + lag),
          constraintType: 'end',
        }

      case 'SF':
        // Start-to-Finish: Successor finishes when predecessor starts
        return {
          constraintDate: new Date(predecessorDates.startDate.getTime() + lag),
          constraintType: 'end',
        }
    }
  }

  /**
   * Calculate the earliest start date for a task based on all its predecessor dependencies.
   *
   * @param dependencies - All dependencies where this task is the successor
   * @param predecessorDates - Map of predecessor ID to their dates
   * @param taskDuration - Duration of the successor task in milliseconds
   * @returns The earliest date the task can start
   */
  static calculateEarliestStart(
    dependencies: readonly IDependency[],
    predecessorDates: ReadonlyMap<TaskId, ITimeRange>,
    taskDuration: number
  ): Date | null {
    if (dependencies.length === 0) return null

    let maxStartConstraint: Date | null = null

    for (const dep of dependencies) {
      const predDates = predecessorDates.get(dep.predecessorId)
      if (!predDates) continue

      const constraint = this.calculateConstraint(dep, predDates)

      // Convert end constraints to start constraints
      let startConstraint: Date
      if (constraint.constraintType === 'end') {
        // If the constraint is on the end, work backwards to get start
        startConstraint = new Date(constraint.constraintDate.getTime() - taskDuration)
      } else {
        startConstraint = constraint.constraintDate
      }

      if (maxStartConstraint === null || startConstraint > maxStartConstraint) {
        maxStartConstraint = startConstraint
      }
    }

    return maxStartConstraint
  }

  /**
   * Calculate the latest finish date for a task based on all its successor dependencies.
   * Used in backward pass of critical path calculation.
   *
   * @param dependencies - All dependencies where this task is the predecessor
   * @param successorDates - Map of successor ID to their latest dates
   * @param taskDuration - Duration of the predecessor task in milliseconds
   * @returns The latest date the task can finish
   */
  static calculateLatestFinish(
    dependencies: readonly IDependency[],
    successorDates: ReadonlyMap<TaskId, ITimeRange>,
    taskDuration: number
  ): Date | null {
    if (dependencies.length === 0) return null

    let minFinishConstraint: Date | null = null

    for (const dep of dependencies) {
      const succDates = successorDates.get(dep.successorId)
      if (!succDates) continue

      // Work backwards from successor's latest dates
      let finishConstraint: Date

      switch (dep.type) {
        case 'FS':
          // Successor starts at succDates.startDate, so predecessor must finish before that minus lag
          finishConstraint = new Date(succDates.startDate.getTime() - dep.lag)
          break

        case 'SS':
          // Successor starts at succDates.startDate, predecessor must start before that minus lag
          // So predecessor must finish before that minus lag plus duration
          finishConstraint = new Date(succDates.startDate.getTime() - dep.lag + taskDuration)
          break

        case 'FF':
          // Successor finishes at succDates.endDate, predecessor must finish before that minus lag
          finishConstraint = new Date(succDates.endDate.getTime() - dep.lag)
          break

        case 'SF':
          // Successor finishes at succDates.endDate, predecessor must start before that minus lag
          // So predecessor must finish before that minus lag plus duration
          finishConstraint = new Date(succDates.endDate.getTime() - dep.lag + taskDuration)
          break
      }

      if (minFinishConstraint === null || finishConstraint < minFinishConstraint) {
        minFinishConstraint = finishConstraint
      }
    }

    return minFinishConstraint
  }
}
