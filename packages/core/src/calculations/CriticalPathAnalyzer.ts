/**
 * CriticalPathAnalyzer - Single responsibility: Critical path calculation
 *
 * Implements the Critical Path Method (CPM) algorithm to find
 * the longest path through the project network.
 */

import type { DependencyGraph } from '@/core/DependencyGraph.ts'
import type { ICriticalPathConfig, TaskId } from '@/types/index.ts'
import { DEFAULT_CRITICAL_PATH_CONFIG } from '@/types/index.ts'

import { TaskStore } from '@/core'
import { duration, ITimeRange } from '@/types/time.ts'
import { postOrderTraversal } from '@/utils/postOrderTraversal.ts'

import { ConstraintResolver } from './ConstraintResolver.ts'
import { ProjectTimeTree } from './ProjectTimeTree.ts'
import { WorkingCalendar } from './WorkingCalendar.ts'

export interface ICriticalPathResult {
  /**
   * Task IDs on the critical path (in order)
   */
  readonly criticalPath: ReadonlySet<TaskId>

  readonly criticalPathByGroup: ReadonlyMap<TaskId, ReadonlySet<TaskId>>

  readonly delayed: ReadonlySet<TaskId>

  /**
   * Total slack (float) for each task in milliseconds of working time
   */
  readonly taskSlack: ReadonlyMap<TaskId, number>

  readonly earliest: ReadonlyMap<TaskId, ITimeRange>

  readonly latest: ReadonlyMap<TaskId, ITimeRange>
}

const EVERY_DAY = new WorkingCalendar({ workingDays: [0, 1, 2, 3, 4, 5, 6], holidays: [] })

export class CriticalPathAnalyzer {
  private config: ICriticalPathConfig
  private readonly taskStore: TaskStore
  private calendar: WorkingCalendar
  private dependencyTimeTree: DependencyTimeTree
  private projectTimeTree: ProjectTimeTree

  /** Every day is a working day by default */
  constructor(taskStore: TaskStore, config: Partial<ICriticalPathConfig> = {}, calendar = EVERY_DAY) {
    this.taskStore = taskStore
    this.calendar = calendar
    this.dependencyTimeTree = new DependencyTimeTree(this.taskStore, this.calendar)
    this.projectTimeTree = new ProjectTimeTree(this.taskStore, this.calendar)
    this.config = { ...DEFAULT_CRITICAL_PATH_CONFIG, ...config }
  }

  getConfig(): ICriticalPathConfig {
    return this.config
  }

  updateConfig(updates: Partial<ICriticalPathConfig>): void {
    this.config = { ...this.config, ...updates }
  }

  setCalendar(calendar: WorkingCalendar): void {
    this.calendar = calendar
    this.reset()
  }

  analyze(dependencyGraph: DependencyGraph, taskIds: ReadonlySet<TaskId>): ICriticalPathResult {
    if (taskIds.size === 0) {
      return this.emptyResult()
    }

    const earliest = this.forwardPass(dependencyGraph, taskIds)
    const latest = this.backwardPass(dependencyGraph, earliest.keys())

    const criticalPath = new Set<TaskId>()
    const criticalPathByGroup = new Map<TaskId, Set<TaskId>>()
    const taskSlack = new Map<TaskId, number>()
    const delayed = new Set<TaskId>()

    for (const taskId of taskIds) {
      const es = earliest.get(taskId)?.startDate
      const ls = latest.get(taskId)?.startDate

      if (es && ls) {
        const groupId = dependencyGraph.getTaskGroupId(taskId) ?? taskId
        const taskStart = this.dependencyTimeTree.getTiming(taskId).startDate
        const slackStart = this.config.scope === 'project' ? taskStart : es
        const slack = ls.getTime() - slackStart.getTime()

        taskSlack.set(taskId, slack)

        if (slack <= this.config.slackThreshold) {
          criticalPath.add(taskId)
          criticalPathByGroup.set(groupId, (criticalPathByGroup.get(groupId) ?? new Set<TaskId>()).add(taskId))
        }

        if (taskStart.getTime() < es.getTime()) {
          delayed.add(taskId)
        }
      }
    }

    return {
      criticalPath,
      criticalPathByGroup,
      delayed,
      taskSlack,
      earliest: this.toDates(earliest),
      latest: this.toDates(latest),
    }
  }

  clear(taskId: TaskId): void {
    this.dependencyTimeTree.clear(taskId)
    this.projectTimeTree.clear()
  }

  /** Faster than `clear`, but only for a change of dates, not of links or the hierarchy */
  clearDates(taskId: TaskId): void {
    this.dependencyTimeTree.clear(taskId)
    this.projectTimeTree.clearDates(taskId)
  }

  reset(): void {
    this.dependencyTimeTree = new DependencyTimeTree(this.taskStore, this.calendar)
    this.projectTimeTree = new ProjectTimeTree(this.taskStore, this.calendar)
  }

  private toDates(timings: ReadonlyMap<TaskId, ITimeRange>): Map<TaskId, ITimeRange> {
    return new Map([...timings].map(([taskId, timing]) => [taskId, this.calendar.fromWorkingTime(timing)]))
  }

  /**
   * Forward pass: Calculate earliest start (ES) and earliest finish (EF) for all tasks.
   * ES = max(EF of all predecessors + lag)
   * EF = ES + duration
   */
  private forwardPass(dependencyGraph: DependencyGraph, taskIds: Iterable<TaskId>): Map<TaskId, ITimeRange> {
    const earliest = new Map<TaskId, ITimeRange>()

    for (const taskId of taskIds) {
      const time = this.dependencyTimeTree.calculateEarliest(taskId, dependencyGraph) ?? this.getUnlinkedTiming(taskId)
      if (time) {
        earliest.set(taskId, time)
      }
    }

    return earliest
  }

  /**
   * Backward pass: Calculate latest start (LS) and latest finish (LF) for all tasks.
   * LF = min(LS of all successors - lag)
   * LS = LF - duration
   */
  private backwardPass(dependencyGraph: DependencyGraph, taskIds: Iterable<TaskId>): Map<TaskId, ITimeRange> {
    const latest = new Map<TaskId, ITimeRange>()

    for (const taskId of taskIds) {
      const time =
        this.config.scope === 'project'
          ? this.projectTimeTree.calculateLatest(taskId, dependencyGraph)
          : this.dependencyTimeTree.calculateLatest(taskId, dependencyGraph)
      if (time) {
        latest.set(taskId, time)
      }
    }

    return latest
  }

  /** Summaries are skipped, because a top one would need all its tasks to be calculated after every change */
  private getUnlinkedTiming(taskId: TaskId): ITimeRange | null {
    const isIncluded = this.config.scope === 'project' && this.taskStore.get(taskId)?.type !== 'summary'
    return isIncluded ? this.dependencyTimeTree.getTiming(taskId) : null
  }

  private emptyResult(): ICriticalPathResult {
    return {
      criticalPath: new Set(),
      criticalPathByGroup: new Map(),
      delayed: new Set(),
      taskSlack: new Map(),
      earliest: new Map(),
      latest: new Map(),
    }
  }
}

/** All the dates here are in working time */
class DependencyTimeTree {
  private readonly _earliest = new Map<TaskId | null, Map<TaskId, ITimeRange>>()
  private readonly _latest = new Map<TaskId | null, Map<TaskId, ITimeRange>>()
  private readonly _groupEnds = new Map<TaskId, Date>()
  private readonly _taskToGroupId = new Map<TaskId, TaskId | null>()
  private readonly _taskStore: TaskStore
  private readonly _calendar: WorkingCalendar

  constructor(taskStore: TaskStore, calendar: WorkingCalendar) {
    this._taskStore = taskStore
    this._calendar = calendar
  }

  getTiming(taskId: TaskId): ITimeRange {
    return this._calendar.toWorkingTime(this._taskStore.getTaskDates(taskId)!)
  }

  clear(taskId: TaskId): void {
    const groupId = this._taskToGroupId.get(taskId) ?? null
    if (groupId !== null) {
      this._earliest.delete(groupId)
      this._latest.delete(groupId)
      this._groupEnds.delete(groupId)
    } else {
      this._earliest.get(null)?.delete(taskId)
      this._latest.get(null)?.delete(taskId)
    }
  }

  calculateEarliest(taskId: TaskId, dependencyGraph: DependencyGraph): ITimeRange | null {
    const groupId = dependencyGraph.getTaskGroupId(taskId)
    const dates = this._earliest.get(groupId)?.get(taskId) ?? null
    if (dates) {
      return dates
    }
    return this.doCalculateEarliestAndGroupEnds(taskId, dependencyGraph)
  }

  private doCalculateEarliestAndGroupEnds(taskId: TaskId, dependencyGraph: DependencyGraph): ITimeRange | null {
    const groupId = dependencyGraph.getTaskGroupId(taskId)
    if (groupId === null) {
      return null
    }

    // Groups are keyed by their root, so a non-root task resolves to nothing here.
    for (const depId of dependencyGraph.getGroup(groupId)) {
      const dep = dependencyGraph.get(depId)
      if (dep) {
        this.doCalculateEarliestAndGroupEndForTask(dep.successorId, groupId, dependencyGraph)
        this.doCalculateEarliestAndGroupEndForTask(dep.predecessorId, groupId, dependencyGraph)
      }
    }

    return this._earliest.get(groupId)?.get(taskId) ?? null
  }

  private doCalculateEarliestAndGroupEndForTask(
    taskId: TaskId,
    groupId: TaskId,
    dependencyGraph: DependencyGraph
  ): ITimeRange | null {
    postOrderTraversal(
      taskId,
      (id, isVisited) => !isVisited && !(this._earliest.get(groupId)?.has(id) ?? false),
      (id) => dependencyGraph.getPredecessorIds(id),
      (id) => {
        const predecessors = dependencyGraph.getPredecessors(id)
        const timing = this.getTiming(id)
        const constrainedStart = ConstraintResolver.calculateEarliestStart(
          predecessors,
          this._earliest.get(groupId) ?? new Map(),
          duration(timing)
        )
        const es = constrainedStart
          ? new Date(Math.max(timing.startDate.getTime(), constrainedStart.getTime()))
          : timing.startDate
        const ef = new Date(es.getTime() + duration(timing))

        this._earliest.set(groupId, (this._earliest.get(groupId) ?? new Map()).set(id, { startDate: es, endDate: ef }))
        this._taskToGroupId.set(id, groupId)

        const groupEnd = this._groupEnds.get(groupId) ?? new Date(0)
        this._groupEnds.set(groupId, ef > groupEnd ? ef : groupEnd)
      }
    )

    return this._earliest.get(groupId)?.get(taskId) ?? null
  }

  calculateLatest(taskId: TaskId, dependencyGraph: DependencyGraph): ITimeRange | null {
    const groupId = dependencyGraph.getTaskGroupId(taskId)
    const dates = this._latest.get(groupId)?.get(taskId) ?? null
    if (dates) {
      return dates
    }
    return this.doCalculateLatest(taskId, dependencyGraph)
  }

  private doCalculateLatest(taskId: TaskId, dependencyGraph: DependencyGraph): ITimeRange | null {
    const groupId = dependencyGraph.getTaskGroupId(taskId)

    postOrderTraversal(
      taskId,
      (id, isVisited) => !isVisited && !(this._latest.get(groupId)?.has(id) ?? false),
      (id) => dependencyGraph.getSuccessorIds(id),
      (id) => {
        const successors = dependencyGraph.getSuccessors(id)
        const timing = this.getTiming(id)
        const constrainedFinish = ConstraintResolver.calculateLatestFinish(
          successors,
          this._latest.get(groupId) ?? new Map(),
          duration(timing)
        )

        const componentEnd = groupId !== null ? this.calculateGroupEnd(groupId, dependencyGraph) : null

        if (componentEnd) {
          const lf = constrainedFinish
            ? new Date(Math.min(constrainedFinish.getTime(), componentEnd.getTime()))
            : componentEnd

          const ls = new Date(lf.getTime() - duration(timing))

          this._latest.set(
            groupId,
            (this._latest.get(groupId) ?? new Map()).set(id, {
              startDate: ls,
              endDate: lf,
            })
          )
          this._taskToGroupId.set(id, groupId)
        }
      }
    )
    return this._latest.get(groupId)?.get(taskId) ?? null
  }

  private calculateGroupEnd(groupId: TaskId, dependencyGraph: DependencyGraph): Date {
    if (!this._groupEnds.has(groupId)) {
      this.doCalculateEarliestAndGroupEnds(groupId, dependencyGraph)
    }
    return this._groupEnds.get(groupId)!
  }
}
