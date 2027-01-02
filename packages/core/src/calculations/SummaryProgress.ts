import type { TaskStore } from '@/core/TaskStore.ts'
import type { TaskId } from '@/types/index.ts'

import { MS_PER_DAY } from '@/utils/date.ts'

import type { WorkingCalendar } from './WorkingCalendar.ts'

interface Work {
  /** In whole milliseconds of working time, so that the sums have no rounding errors */
  duration: number
  /** The progress in percents multiplied by the duration */
  weightedProgress: number
}

/** Calculates the progress of summaries. Long subtasks count more than short ones, and milestones don't count. */
export class SummaryProgress {
  private readonly work = new Map<TaskId, Work>()
  private readonly taskStore: TaskStore
  private readonly calendar: WorkingCalendar

  constructor(taskStore: TaskStore, calendar: WorkingCalendar) {
    this.taskStore = taskStore
    this.calendar = calendar
  }

  /** In whole percents, unknown without subtasks that have a duration */
  get(summaryId: TaskId): number | undefined {
    const { duration, weightedProgress } = this.getWork(summaryId)
    // 100% means that everything is finished, so it's never rounded up
    return duration > 0 ? Math.floor(weightedProgress / duration) : undefined
  }

  /** Has to be called after a change of the task, and before it gets another parent or is removed */
  clear(taskId: TaskId): void {
    for (const id of [taskId, ...this.taskStore.ancestors(taskId)]) {
      this.work.delete(id)
    }
  }

  private getWork(taskId: TaskId): Work {
    let work = this.work.get(taskId)
    if (!work) {
      work = this.calculateWork(taskId)
      this.work.set(taskId, work)
    }
    return work
  }

  private calculateWork(taskId: TaskId): Work {
    const task = this.taskStore.get(taskId)!
    if (task.type === 'task') {
      const duration = Math.round(this.calendar.getDuration(task) * MS_PER_DAY)
      return { duration, weightedProgress: duration * (task.finished ? 100 : task.progress) }
    }

    const sum: Work = { duration: 0, weightedProgress: 0 }
    for (const childId of this.taskStore.getChildren(taskId)) {
      const { duration, weightedProgress } = this.getWork(childId)
      sum.duration += duration
      sum.weightedProgress += weightedProgress
    }
    return sum
  }
}
