/**
 * TaskStore - Task collection management with live hierarchy tracking
 *
 * Maintains task storage, hierarchy (children, levels, dates), and a flat
 * sorted list — all updated in-place on every add/remove/update.
 */

import type { ITaskInput, ITaskPosition, ITaskPredicate, ITaskUpdate, Task, TaskId, TaskType } from '@/types/index.ts'

import { TaskList } from '@/core/TaskList.ts'
import { TaskTree } from '@/core/TaskTree.ts'
import { ITimeRange } from '@/types/time.ts'
import { MS_PER_DAY } from '@/utils/date.ts'
import { invariant } from '@/utils/invariant.ts'

function toDate(value: Date | string | number | undefined, fallback: Date): Date {
  return value === undefined ? fallback : parseDate(value)
}

function parseDate(value: Date | string | number): Date {
  if (value instanceof Date) return value
  const date = new Date(value)
  invariant(!isNaN(date.getTime()), 'Invalid date value')
  return date
}

function parseOptionalDate(value: Date | string | number | null | undefined): Date | undefined {
  return value == null ? undefined : parseDate(value)
}

function clampProgress(progress: number): number {
  return Math.max(0, Math.min(100, progress))
}

function endDateFromDuration(startDate: Date, durationDays: number): Date {
  return new Date(startDate.getTime() + durationDays * MS_PER_DAY)
}

export class TaskStore {
  private tasks = new TaskTree()
  private flatList = new TaskList()
  private idCounter = 0

  private timings = new Map<TaskId, ITimeRange>()
  private collapsedIds = new Set<TaskId>()
  private collapsedIdsBeforeFilter: Set<TaskId> | null = null
  /** Keeps the removed tasks too, so they are still hidden when the removal is undone */
  private nonMatchingIds = new Set<TaskId>()
  private nonMatchingSize = 0

  add(input: ITaskInput): Task {
    return this.insertAfter(input)
  }

  /** Inserts first among siblings when `afterId` is null, last when it is omitted */
  insertAfter(input: ITaskInput, afterId?: TaskId | null): Task {
    const id = input.id ?? this.generateId()
    invariant(!this.tasks.has(id), `Task with id "${id}" already exists`)
    const task = this.createTask(id, input)
    return this.insertTaskAfter(task, afterId)
  }

  addMany(inputs: readonly ITaskInput[]): readonly Task[] {
    return inputs.map((input) => this.add(input))
  }

  get(id: TaskId): Task | undefined {
    return this.tasks.get(id)
  }

  getAll(): readonly Task[] {
    return this.tasks.getAll()
  }

  getTimings(): ReadonlyMap<TaskId, ITimeRange> {
    return this.timings
  }

  update(id: TaskId, updates: ITaskUpdate): Task | undefined {
    const existing = this.tasks.get(id)
    if (!existing) return undefined

    const { type = existing.type, startDate } = updates
    const task = type === existing.type ? existing : this.changeType(existing, type, startDate)
    const updated = this.applyUpdates(task, updates)
    this.tasks.set(updated)
    this.updateDates(updated)

    return updated
  }

  remove(id: TaskId): readonly TaskId[] {
    const task = this.tasks.get(id)

    if (!task) {
      return []
    }

    const removed = this.tasks.remove(id)
    // Visible rows of a subtree form one contiguous block starting at its root
    const visibleCount = removed.filter((removedId) => this.flatList.has(removedId)).length
    if (visibleCount > 0) {
      this.flatList.removeAt(this.flatList.getIndex(id), visibleCount)
    }

    for (const removedId of removed) {
      this.timings.delete(removedId)
      this.collapsedIds.delete(removedId)
      if (!this.matchesFilter(removedId)) this.nonMatchingSize--
    }

    const parent = task.parentId !== null ? this.tasks.get(task.parentId) : null
    if (parent) {
      this.updateDates(parent)
    }

    return removed
  }

  removeMany(ids: readonly TaskId[]): readonly TaskId[] {
    const removed: TaskId[] = []
    for (const id of ids) {
      removed.push(...this.remove(id))
    }
    return removed
  }

  /** Moves the task right after `afterId`, or first among the children of `parentId` when it is null */
  moveTask(taskId: TaskId, parentId: TaskId | null, afterId: TaskId | null): boolean {
    const task = this.tasks.get(taskId)
    if (!task) return false

    if (parentId === taskId) return false
    if (parentId !== null && !this.tasks.has(parentId)) return false
    if (parentId !== null && this.tasks.subtree(taskId).includes(parentId)) return false
    if (afterId !== null && (afterId === taskId || this.tasks.get(afterId)?.parentId !== parentId)) return false

    const subtreeIds = this.tasks.subtree(taskId)
    const tasks = subtreeIds.map((id) => this.tasks.get(id)!)
    const collapsed = subtreeIds.filter((id) => this.collapsedIds.has(id))

    this.remove(taskId)

    for (const id of collapsed) {
      this.collapsedIds.add(id)
    }

    const rootTask = { ...tasks[0]!, parentId }
    this.insertTaskAfter(rootTask, afterId)

    for (const task of tasks.slice(1)) {
      this.insertTaskAfter(task)
    }

    return true
  }

  has(id: TaskId): boolean {
    return this.tasks.has(id)
  }

  get size(): number {
    return this.tasks.size
  }

  get visibleSize(): number {
    return this.flatList.size
  }

  clear(): void {
    this.tasks.clear()
    this.flatList.clear()
    this.timings.clear()
    this.collapsedIds.clear()
    this.collapsedIdsBeforeFilter = null
    this.nonMatchingIds.clear()
    this.nonMatchingSize = 0
  }

  getChildren(taskId: TaskId): readonly TaskId[] {
    return this.tasks.getChildren(taskId)
  }

  getSiblings(taskId: TaskId): readonly TaskId[] {
    return this.tasks.getSiblings(taskId)
  }

  getPosition(taskId: TaskId): ITaskPosition | undefined {
    const task = this.tasks.get(taskId)
    if (!task) return undefined

    const siblings = this.tasks.getSiblings(taskId)
    return { parentId: task.parentId, afterId: siblings[siblings.indexOf(taskId) - 1] ?? null }
  }

  getLevel(taskId: TaskId): number {
    return this.tasks.getLevel(taskId)
  }

  ancestors(taskId: TaskId): readonly TaskId[] {
    const ancestors = []
    let parentId = this.tasks.get(taskId)?.parentId

    while (parentId != null) {
      ancestors.push(parentId)
      parentId = this.tasks.get(parentId)?.parentId
    }

    return ancestors
  }

  getIndex(taskId: TaskId): number {
    return this.flatList.getIndex(taskId)
  }

  getAt(index: number): TaskId | undefined {
    return this.flatList.getAt(index)
  }

  /** Starts with 1 and also counts the hidden tasks of collapsed summaries */
  getRowNumber(taskId: TaskId): number {
    return this.tasks.getIndex(taskId) + 1
  }

  getIdByRowNumber(rowNumber: number): TaskId | undefined {
    return this.tasks.getAt(rowNumber - 1)
  }

  getTaskDates(taskId: TaskId): ITimeRange | undefined {
    return this.timings.get(taskId)
  }

  /** From the start of the first task to the end of the last one */
  getProjectDates(): ITimeRange | null {
    return this.getUnion(this.tasks.getRoots())
  }

  getParentSummary(taskId: TaskId): TaskId | undefined {
    const parentIds = this.ancestors(taskId)
    for (const parentId of parentIds) {
      const parent = this.tasks.get(parentId)
      if (parent != null && parent.type === 'summary') {
        return parentId
      }
    }
    return undefined
  }

  toggleCollapse(taskId: TaskId): boolean {
    const subtree = this.tasks.subtree(taskId).slice(1)
    if (this.collapsedIds.has(taskId)) {
      this.collapsedIds.delete(taskId)
      this.flatList.addAfter(taskId, ...subtree.filter((it) => !this.isHidden(it)))
    } else {
      this.collapsedIds.add(taskId)
      const visibleCount = subtree.filter((it) => this.flatList.has(it)).length
      if (visibleCount > 0) {
        this.flatList.removeAfter(taskId, visibleCount)
      }
    }
    return this.collapsedIds.has(taskId)
  }

  setCollapsed(taskId: TaskId, collapsed: boolean): void {
    if (this.collapsedIds.has(taskId) === collapsed) {
      return
    }
    this.toggleCollapse(taskId)
  }

  isCollapsed(taskId: TaskId): boolean {
    return this.collapsedIds.has(taskId)
  }

  expandAll(): void {
    this.collapsedIds.clear()
    this.updateVisibleTasks()
  }

  collapseAll(): void {
    for (const task of this.tasks.getAll()) {
      if (task.type === 'summary') {
        this.collapsedIds.add(task.id)
      }
    }
    this.updateVisibleTasks()
  }

  get isFiltered(): boolean {
    return this.collapsedIdsBeforeFilter !== null
  }

  get matchingSize(): number {
    return this.size - this.nonMatchingSize
  }

  matchesFilter(taskId: TaskId): boolean {
    return !this.nonMatchingIds.has(taskId)
  }

  /** Shows only the tasks that match, with their parents, or all tasks again for null */
  setFilter(predicate: ITaskPredicate | null): void {
    const nonMatching = predicate ? this.getAll().filter((task) => !predicate(task)) : []
    this.nonMatchingIds = new Set(nonMatching.map(({ id }) => id))
    this.nonMatchingSize = nonMatching.length

    if (predicate) {
      // The matches must be visible, and the user gets the collapsed tasks back after the filter
      this.collapsedIdsBeforeFilter ??= this.collapsedIds
      this.collapsedIds = new Set()
    } else {
      this.collapsedIds = this.collapsedIdsBeforeFilter ?? this.collapsedIds
      this.collapsedIdsBeforeFilter = null
    }
    this.updateVisibleTasks()
  }

  isVisible(taskId: TaskId): boolean {
    return this.flatList.has(taskId)
  }

  private insertTaskAfter(task: Task, relativeId?: TaskId | null): Task {
    if (relativeId === undefined) this.tasks.add(task)
    else this.tasks.addAfter(task, relativeId)

    if (!this.matchesFilter(task.id)) this.nonMatchingSize++

    // The filter hides the parents until one of their subtasks matches
    for (const id of [...this.ancestors(task.id).toReversed(), task.id]) {
      if (this.tasks.has(id) && !this.isVisible(id) && !this.isHidden(id)) this.showTask(id)
    }
    this.updateDates(task)
    return task
  }

  private showTask(taskId: TaskId): void {
    let index = this.tasks.getIndex(taskId) - 1
    while (index >= 0 && !this.isVisible(this.tasks.getAt(index)!)) index--

    const previousId = this.tasks.getAt(index)
    this.flatList.addAt(previousId === undefined ? 0 : this.flatList.getIndex(previousId) + 1, taskId)
  }

  private updateVisibleTasks(): void {
    this.flatList.clear()
    for (const id of this.tasks.allIds()) {
      if (!this.isHidden(id)) this.flatList.add(id)
    }
  }

  private isHidden(taskId: TaskId): boolean {
    return !this.passesFilter(taskId) || this.ancestors(taskId).some((id) => this.collapsedIds.has(id))
  }

  /** A parent passes together with its subtasks */
  private passesFilter(taskId: TaskId): boolean {
    return this.matchesFilter(taskId) || this.getChildren(taskId).some((id) => this.passesFilter(id))
  }

  /** `grownChildId` is the only subtask that changed, if it's new or got longer. Then the other ones don't matter. */
  private updateDates(task: Task, grownChildId?: TaskId): void {
    const id = task.id
    const oldRange = this.timings.get(id)

    switch (task.type) {
      case 'milestone':
        this.timings.set(id, { startDate: task.date, endDate: task.date })
        break
      case 'task':
        this.timings.set(id, { startDate: task.startDate, endDate: task.endDate })
        break
      case 'summary': {
        const now = new Date()
        const ids = grownChildId === undefined ? this.getChildren(id) : [id, grownChildId]
        this.timings.set(id, this.getUnion(ids) ?? oldRange ?? { startDate: now, endDate: now })
        break
      }
    }
    const newRange = this.timings.get(id)!

    if (
      newRange.startDate.getTime() !== oldRange?.startDate.getTime() ||
      newRange.endDate.getTime() !== oldRange?.endDate.getTime()
    ) {
      const parent = task.parentId != null ? this.tasks.get(task.parentId) : null
      if (parent) {
        const hasGrown = !oldRange || (newRange.startDate <= oldRange.startDate && newRange.endDate >= oldRange.endDate)
        // An empty summary has dates too, but they don't come from subtasks
        const isOnlyChild = this.getChildren(parent.id).length === 1
        this.updateDates(parent, hasGrown && !isOnlyChild ? id : undefined)
      }
    }
  }

  private getUnion(ids: readonly TaskId[]): ITimeRange | null {
    let minStart = Infinity
    let maxEnd = -Infinity

    for (const id of ids) {
      const range = this.timings.get(id)
      if (!range) continue
      minStart = Math.min(minStart, range.startDate.getTime())
      maxEnd = Math.max(maxEnd, range.endDate.getTime())
    }

    if (minStart === Infinity || maxEnd === -Infinity) {
      return null
    }
    return { startDate: new Date(minStart), endDate: new Date(maxEnd) }
  }

  private createTask(id: TaskId, input: ITaskInput): Task {
    const type: TaskType = input.type ?? 'task'
    const now = new Date()
    const deadline = parseOptionalDate(input.deadline)

    switch (type) {
      case 'milestone':
        return {
          id,
          type: 'milestone',
          name: input.name,
          date: toDate(input.startDate, now),
          pinned: input.pinned ?? false,
          parentId: input.parentId ?? null,
          categoryId: input.categoryId,
          properties: input.properties,
          deadline,
        }

      case 'summary':
        return {
          id,
          type: 'summary',
          name: input.name,
          parentId: input.parentId ?? null,
          categoryId: input.categoryId,
          properties: input.properties,
          deadline,
        }

      case 'task': {
        const startDate = toDate(input.startDate, now)
        const endDate =
          input.endDate !== undefined ? toDate(input.endDate, now) : endDateFromDuration(startDate, input.duration ?? 1)

        return {
          id,
          type: 'task',
          name: input.name,
          startDate,
          endDate,
          progress: clampProgress(input.progress ?? 0),
          finished: input.finished ?? false,
          pinned: input.pinned ?? false,
          parentId: input.parentId ?? null,
          categoryId: input.categoryId,
          properties: input.properties,
          deadline,
        }
      }
    }
  }

  private changeType(task: Task, type: TaskType, startDate?: ITaskUpdate['startDate']): Task {
    const dates = this.timings.get(task.id)!
    const hasDuration = dates.endDate > dates.startDate

    return this.createTask(task.id, {
      ...task,
      type,
      startDate: startDate ?? dates.startDate,
      // A milestone has no duration, so a task made from it gets the default one
      endDate: hasDuration ? dates.endDate : undefined,
    })
  }

  private applyUpdates(task: Task, updates: ITaskUpdate): Task {
    const { name, startDate, endDate, duration, progress, finished, pinned } = updates
    const categoryId = updates.categoryId === undefined ? task.categoryId : (updates.categoryId ?? undefined)
    const properties = updates.properties === undefined ? task.properties : (updates.properties ?? undefined)
    const deadline = updates.deadline === undefined ? task.deadline : parseOptionalDate(updates.deadline)

    switch (task.type) {
      case 'milestone': {
        return {
          ...task,
          name: name ?? task.name,
          categoryId,
          properties,
          deadline,
          date: startDate !== undefined ? toDate(startDate, task.date) : task.date,
          pinned: pinned ?? task.pinned,
        }
      }

      case 'summary': {
        return {
          ...task,
          name: name ?? task.name,
          categoryId,
          properties,
          deadline,
        }
      }

      case 'task': {
        let newStartDate = task.startDate
        let newEndDate = task.endDate

        if (startDate !== undefined) {
          newStartDate = toDate(startDate, task.startDate)
        }

        if (endDate !== undefined) {
          newEndDate = toDate(endDate, task.endDate)
        } else if (duration !== undefined) {
          newEndDate = endDateFromDuration(newStartDate, duration)
        }

        return {
          ...task,
          name: name ?? task.name,
          categoryId,
          properties,
          deadline,
          startDate: newStartDate,
          endDate: newEndDate,
          progress: progress !== undefined ? clampProgress(progress) : task.progress,
          finished: finished !== undefined ? finished : task.finished,
          pinned: pinned ?? task.pinned,
        }
      }
    }
  }

  private generateId(): TaskId {
    return `task_${++this.idCounter}`
  }
}
