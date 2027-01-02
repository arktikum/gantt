import type { DependencyGraph } from '@/core/DependencyGraph.ts'
import type { TaskStore } from '@/core/TaskStore.ts'
import type { IDependency, TaskId } from '@/types/index.ts'

import { duration, type ITimeRange } from '@/types/time.ts'
import { postOrderTraversal } from '@/utils/postOrderTraversal.ts'

import type { WorkingCalendar } from './WorkingCalendar.ts'

import { ConstraintResolver } from './ConstraintResolver.ts'

interface ILatestRange extends ITimeRange {
  /** In milliseconds */
  readonly slack: number
}

/** Calculates how late tasks can be without moving the end of the project. All the dates here are in working time. */
export class ProjectTimeTree {
  private readonly latest = new Map<TaskId, ILatestRange>()
  private readonly order: TaskId[] = []
  private readonly taskStore: TaskStore
  private readonly calendar: WorkingCalendar
  private projectEnd = 0
  private isProjectEndValid = false

  constructor(taskStore: TaskStore, calendar: WorkingCalendar) {
    this.taskStore = taskStore
    this.calendar = calendar
  }

  clear(): void {
    this.latest.clear()
    this.order.length = 0
    this.isProjectEndValid = false
  }

  /** Keeps the tasks that don't depend on the changed one, so that dragging stays fast */
  clearDates(taskId: TaskId): void {
    while (this.latest.has(taskId)) {
      this.latest.delete(this.order.pop()!)
    }
    this.isProjectEndValid = false
  }

  calculateLatest(taskId: TaskId, dependencyGraph: DependencyGraph): ITimeRange {
    this.updateProjectEnd()
    if (!this.latest.has(taskId)) {
      postOrderTraversal(
        taskId,
        (id, isVisited) => !isVisited && !this.latest.has(id),
        (id) => [
          ...this.taskStore.getChildren(id),
          ...this.getSuccessors(id, dependencyGraph).map(({ successorId }) => successorId),
        ],
        (id) => {
          this.latest.set(id, this.getLatest(id, dependencyGraph))
          this.order.push(id)
        }
      )
    }
    return this.latest.get(taskId)!
  }

  private getLatest(taskId: TaskId, dependencyGraph: DependencyGraph): ILatestRange {
    const timing = this.calendar.toWorkingTime(this.taskStore.getTaskDates(taskId)!)
    const successors = this.getSuccessors(taskId, dependencyGraph)
    const latestEnd = ConstraintResolver.calculateLatestFinish(successors, this.latest, duration(timing))

    let slack = Math.min(latestEnd?.getTime() ?? Infinity, this.projectEnd) - timing.endDate.getTime()
    // A summary moves together with its subtasks
    for (const childId of this.taskStore.getChildren(taskId)) {
      slack = Math.min(slack, this.latest.get(childId)?.slack ?? Infinity)
    }

    return {
      startDate: new Date(timing.startDate.getTime() + slack),
      endDate: new Date(timing.endDate.getTime() + slack),
      slack,
    }
  }

  /** The start of a summary doesn't limit all its subtasks, so they get only the links from its end */
  private getSuccessors(taskId: TaskId, dependencyGraph: DependencyGraph): readonly IDependency[] {
    const successors = [...dependencyGraph.getSuccessors(taskId)]
    for (const ancestorId of this.taskStore.ancestors(taskId)) {
      for (const dependency of dependencyGraph.getSuccessors(ancestorId)) {
        if (dependency.type === 'FS' || dependency.type === 'FF') successors.push(dependency)
      }
    }
    return successors
  }

  private updateProjectEnd(): void {
    if (this.isProjectEndValid) return

    const projectEnd = this.calendar.toWorkingTime(this.taskStore.getProjectDates()!).endDate.getTime()
    if (projectEnd !== this.projectEnd) this.clear()
    this.projectEnd = projectEnd
    this.isProjectEndValid = true
  }
}
