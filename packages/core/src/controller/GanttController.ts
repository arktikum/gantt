/**
 * GanttController - Facade coordinating all components
 *
 * This is the main entry point for consumers. It orchestrates
 * the various specialized components and provides a clean API.
 */

import { CriticalPathAnalyzer, type ICriticalPathResult } from '@/calculations/CriticalPathAnalyzer.ts'
import { isLate } from '@/calculations/isLate.ts'
import { SummaryProgress } from '@/calculations/SummaryProgress.ts'
import { TimelineCalculator } from '@/calculations/TimelineCalculator.ts'
import { WorkingCalendar } from '@/calculations/WorkingCalendar.ts'
import { missesDeadline } from '@/core/deadline.ts'
import { DependencyGraph } from '@/core/DependencyGraph.ts'
import { TaskStore } from '@/core/TaskStore.ts'
import { EventEmitter } from '@/events/EventEmitter.ts'
import { LayoutEngine } from '@/layout/LayoutEngine.ts'
import { VirtualizationController } from '@/layout/VirtualizationController.ts'
import {
  CriticalPathScope,
  DEFAULT_CRITICAL_PATH_CONFIG,
  DEFAULT_TIMELINE_CONFIG,
  DEFAULT_VIRTUALIZATION_CONFIG,
  DependencyId,
  IDependency,
  IDependencyInput,
  IDependencyPath,
  IGanttEventMap,
  IGanttOptions,
  IRemovedTask,
  ITaskChange,
  ITaskComputed,
  ITaskInput,
  ITaskInsertion,
  ITaskPredicate,
  ITaskUpdate,
  ITimelineConfig,
  IViewport,
  IVirtualizationConfig,
  IVirtualizedResult,
  Task,
  TaskId,
  TimeScaleUnit,
  Unsubscribe,
} from '@/types/index.ts'
import { getToday, MS_PER_DAY } from '@/utils/date.ts'
import { invariant } from '@/utils/invariant.ts'

export class GanttController {
  private readonly taskStore: TaskStore
  private readonly dependencyGraph: DependencyGraph

  private readonly timeline: TimelineCalculator
  private calendar: WorkingCalendar
  private criticalPathAnalyzer: CriticalPathAnalyzer
  private summaryProgress: SummaryProgress

  private layoutEngine: LayoutEngine
  private virtualization: VirtualizationController

  private events: EventEmitter<IGanttEventMap>

  private _viewport: IViewport
  private _editingTaskId: TaskId | null = null

  private _selectedTaskIds = new Set<TaskId>()
  private _selectionAnchor: TaskId | null = null
  private _selectedDependencyId: DependencyId | null = null
  private _visibleTasks: readonly ITaskComputed[] = []
  private _visibleDependencies: readonly IDependencyPath[] = []

  private _layout: IVirtualizedResult
  private batchDepth = 0

  constructor(options: Partial<IGanttOptions> = {}) {
    this.events = new EventEmitter()

    this.taskStore = options.taskStore ?? new TaskStore()
    this.dependencyGraph = options.dependencyGraph ?? new DependencyGraph()

    const timelineConfig: ITimelineConfig = {
      ...DEFAULT_TIMELINE_CONFIG,
      ...options.timeline,
    }
    this.timeline = new TimelineCalculator(timelineConfig)
    this.calendar = new WorkingCalendar(timelineConfig)

    this.criticalPathAnalyzer = new CriticalPathAnalyzer(
      this.taskStore,
      {
        ...DEFAULT_CRITICAL_PATH_CONFIG,
        ...options.criticalPath,
      },
      this.calendar
    )
    this.summaryProgress = new SummaryProgress(this.taskStore, this.calendar)

    const virtConfig: IVirtualizationConfig = {
      ...DEFAULT_VIRTUALIZATION_CONFIG,
      ...options.virtualization,
    }

    this.layoutEngine = new LayoutEngine(this.timeline, virtConfig)
    this.virtualization = new VirtualizationController(virtConfig, this.timeline, this.taskStore)

    this._viewport = { x: 0, y: 0, width: 800, height: 600 }
    this._layout = this.virtualization.compute(this._viewport)
  }

  get viewport(): IViewport {
    return this._viewport
  }

  get visibleTasks(): readonly ITaskComputed[] {
    return this._visibleTasks
  }

  get visibleDependencies(): readonly IDependencyPath[] {
    return this._visibleDependencies
  }

  get selectedTasksIds(): ReadonlySet<TaskId> {
    return this._selectedTaskIds
  }

  get editingTaskId(): TaskId | null {
    return this._editingTaskId
  }

  get taskCount(): number {
    return this.taskStore.size
  }

  /** Without the summaries that are visible only because of their subtasks */
  get matchingTaskCount(): number {
    return this.taskStore.matchingSize
  }

  get isFiltered(): boolean {
    return this.taskStore.isFiltered
  }

  get isCriticalPathEnabled(): boolean {
    return this.criticalPathAnalyzer.getConfig().enabled
  }

  get dependencyCount(): number {
    return this.dependencyGraph.size
  }

  /** Makes all changes of `run` a single step in the history */
  batch<T>(run: () => T): T {
    if (this.batchDepth++ === 0) {
      this.events.emit('batch:started', {})
    }
    try {
      return run()
    } finally {
      if (--this.batchDepth === 0) {
        this.events.emit('batch:finished', {})
      }
    }
  }

  addTask(input: ITaskInput): Task {
    const task = this.taskStore.add(input)
    this.invalidateTaskCache(task.id)
    this.recalculate()
    this.events.emit('tasks:added', { tasks: [task] })
    return task
  }

  addTasks(inputs: readonly ITaskInput[]): readonly Task[] {
    const tasks = this.taskStore.addMany(inputs)
    for (const task of tasks) {
      this.invalidateTaskCache(task.id)
    }
    if (inputs.length > 0) {
      this.recalculate()
      this.events.emit('tasks:added', { tasks })
    }
    return tasks
  }

  addTaskAfter(input: ITaskInput, afterId: TaskId | null): Task {
    return this.addTasksAfter([{ input, afterId }])[0]!
  }

  addTasksAfter(insertions: readonly ITaskInsertion[]): readonly Task[] {
    const tasks = insertions.map(({ input, afterId }) => this.taskStore.insertAfter(input, afterId))
    for (const task of tasks) {
      this.invalidateTaskCache(task.id)
    }

    if (insertions.length > 0) {
      this.recalculate()
      this.events.emit('tasks:added', { tasks, afterIds: insertions.map(({ afterId }) => afterId) })
    }
    return tasks
  }

  updateTask(id: TaskId, updates: ITaskUpdate): Task | undefined {
    return this.updateTasks(new Map([[id, updates]]))[0]
  }

  updateTasks(updates: ReadonlyMap<TaskId, ITaskUpdate>): readonly Task[] {
    const changes: ITaskChange[] = []
    for (const [id, update] of updates) {
      const previous = this.taskStore.get(id)
      const current = this.taskStore.update(id, update)
      if (previous && current) {
        changes.push({ previous, current })
        this.summaryProgress.clear(id)

        for (const changedId of [id, ...this.taskStore.ancestors(id)]) {
          this.criticalPathAnalyzer.clearDates(changedId)
        }

        // The deadline of a summary also limits its subtasks
        if (previous.deadline !== current.deadline) {
          this.criticalPathAnalyzer.clear(id)
        }
      }
    }

    if (changes.length > 0) {
      this.recalculate()
      this.events.emit('tasks:updated', { changes })
    }
    return changes.map(({ current }) => current)
  }

  removeTask(id: TaskId): boolean {
    return this.removeTasks([id]).length > 0
  }

  removeTasks(ids: readonly TaskId[]): readonly TaskId[] {
    // Ancestors and positions must be resolved while the removed tasks are still in the store
    const ancestorIds = ids.flatMap((id) => this.taskStore.ancestors(id))
    const removedTasks = this.collectRemovedTasks(ids)
    for (const id of ids) {
      this.summaryProgress.clear(id)
    }
    const removed = this.taskStore.removeMany(ids)
    const removedDependencies: IDependency[] = []

    for (const id of ancestorIds) {
      this.criticalPathAnalyzer.clear(id)
    }
    for (const id of removed) {
      removedDependencies.push(...this.dependencyGraph.getPredecessors(id), ...this.dependencyGraph.getSuccessors(id))
      this.dependencyGraph.removeByTask(id)
      this.criticalPathAnalyzer.clear(id)
    }

    const deselected = removed.filter((id) => this._selectedTaskIds.delete(id))
    if (this._selectionAnchor !== null && removed.includes(this._selectionAnchor)) {
      this._selectionAnchor = null
    }
    if (deselected.length > 0) {
      this.events.emit('selection:changed', {})
    }

    if (removed.length > 0) {
      this.recalculate()
      this.events.emit('tasks:removed', {
        taskIds: removed,
        tasks: removedTasks,
        dependencies: removedDependencies,
      })
    }

    if (this._selectedDependencyId !== null && this.dependencyGraph.get(this._selectedDependencyId) === undefined) {
      this.setDependencySelection(null)
    }
    return removed
  }

  moveTask(taskId: TaskId, parentId: TaskId | null, afterId: TaskId | null): boolean {
    if (parentId !== null && this.hasDependencyWithNewAncestors(taskId, parentId)) {
      return false
    }

    const from = this.taskStore.getPosition(taskId)
    this.invalidateTaskCache(taskId)

    const moved = this.taskStore.moveTask(taskId, parentId, afterId)
    this.invalidateTaskCache(taskId)

    if (from && moved) {
      this.recalculate()
      this.events.emit('tasks:moved', { taskId, from, to: { parentId, afterId } })
    }
    return moved
  }

  /**
   * A summary's dates come from its descendants, so a dependency between them would be circular.
   */
  canConnect(predecessorId: TaskId, successorId: TaskId): boolean {
    return (
      predecessorId !== successorId &&
      !this.taskStore.ancestors(predecessorId).includes(successorId) &&
      !this.taskStore.ancestors(successorId).includes(predecessorId) &&
      !this.dependencyGraph.wouldCreateCycle(predecessorId, successorId)
    )
  }

  getPredecessors(taskId: TaskId): readonly IDependency[] {
    return this.dependencyGraph.getPredecessors(taskId)
  }

  getSuccessors(taskId: TaskId): readonly IDependency[] {
    return this.dependencyGraph.getSuccessors(taskId)
  }

  addDependency(input: IDependencyInput): IDependency {
    invariant(
      this.canConnect(input.predecessorId, input.successorId),
      `Cannot create dependency between "${input.predecessorId}" and "${input.successorId}": same task, nested tasks or a cycle`
    )
    const dep = this.dependencyGraph.add(input)
    this.invalidateDependencyCache(dep)
    this.recalculate()
    this.events.emit('dependencies:added', { dependencies: [dep] })
    return dep
  }

  addDependencies(inputs: readonly IDependencyInput[]): readonly IDependency[] {
    const deps = this.dependencyGraph.addMany(inputs)
    for (const dep of deps) {
      this.invalidateDependencyCache(dep)
    }
    if (deps.length > 0) {
      this.recalculate()
      this.events.emit('dependencies:added', { dependencies: deps })
    }
    return deps
  }

  removeDependency(id: DependencyId): boolean {
    return this.removeDependencies([id])
  }

  removeDependencies(ids: readonly DependencyId[]): boolean {
    const removed: IDependency[] = []
    for (const id of ids) {
      const dep = this.dependencyGraph.get(id)
      if (dep) {
        this.dependencyGraph.remove(id)
        this.invalidateDependencyCache(dep)
        removed.push(dep)
      }
    }
    if (removed.length === 0) {
      return false
    }

    this.recalculate()
    this.events.emit('dependencies:removed', { dependencyIds: removed.map(({ id }) => id), dependencies: removed })

    if (removed.some(({ id }) => id === this._selectedDependencyId)) {
      this.setDependencySelection(null)
    }
    return true
  }

  toggleCollapse(taskId: TaskId): void {
    this.setCollapsed(taskId, !this.taskStore.isCollapsed(taskId))
  }

  setCollapsed(taskId: TaskId, collapsed: boolean): void {
    if (this.taskStore.isCollapsed(taskId) === collapsed) {
      return
    }

    this.taskStore.setCollapsed(taskId, collapsed)

    this.recalculate()
    this.events.emit('collapse:changed', { taskId, isCollapsed: collapsed })
  }

  expandAll(): void {
    this.taskStore.expandAll()
    this.recalculate()
  }

  collapseAll(): void {
    this.taskStore.collapseAll()
    this.recalculate()
  }

  /**
   * Shows only the tasks that match, together with the summaries above them, or all tasks for null.
   * The tasks are checked only once, so they don't disappear while the user edits them.
   */
  setFilter(predicate: ITaskPredicate | null): void {
    if (!predicate && !this.isFiltered) return

    this.taskStore.setFilter(predicate)

    // Otherwise the user could remove selected tasks that are hidden
    if ([...this._selectedTaskIds].some((id) => !this.taskStore.isVisible(id))) this.clearSelection()
    this.recalculate()
    this.events.emit('filter:changed', {})
  }

  setViewport(viewport: Partial<IViewport>): void {
    const prev = this._viewport
    const next = { ...prev, ...viewport }

    if (
      next.x === prev.x &&
      next.y === prev.y &&
      next.width === prev.width &&
      next.height === prev.height &&
      next.bottomInset === prev.bottomInset
    ) {
      return
    }

    this._viewport = next

    this.recalculateLayout()

    // Scrolling within the overscan leaves the rows as they are, so tasks and dependencies stay valid
    if (this.hasVisibleRowsChanged()) {
      this.recalculateVisibleTasks()
      this.recalculateVisibleDependencies()
    }

    this.events.emit('viewport:changed', {
      viewport: this._viewport,
      previousViewport: prev,
    })
  }

  private hasVisibleRowsChanged(): boolean {
    const rows = this._layout.visibleRows
    return rows.length !== this._visibleTasks.length || rows.some((row, i) => row.taskId !== this._visibleTasks[i]?.id)
  }

  private recalculate(): void {
    this.recalculateLayout()
    this.recalculateVisibleTasks()
    this.recalculateVisibleDependencies()
  }

  private recalculateLayout(): void {
    this._layout = this.virtualization.compute(this._viewport)
    this.events.emit('layout:computed', {})
  }

  private recalculateVisibleTasks(): void {
    const visibleTaskIds = this._layout.visibleRows.map((it) => it.taskId)
    this._visibleTasks = this.calculateTasks(new Set<TaskId>(visibleTaskIds))
    this.events.emit('visibleTasks:changed', {})
  }

  private calculateTasks(taskIds: Set<TaskId>): readonly ITaskComputed[] {
    const criticalPath = this.getCriticalPath(taskIds)
    const criticalTasks = criticalPath?.criticalPath ?? new Set()
    const delayedTasks = criticalPath?.delayed ?? new Set()
    const today = getToday()
    return [...taskIds]
      .filter((id) => this.taskStore.has(id))
      .map((id) => {
        const task = this.taskStore.get(id)!
        const dates = this.taskStore.getTaskDates(id)!
        const rowIndex = this.taskStore.getIndex(id)
        const slack = criticalPath?.taskSlack.get(id)
        const progress = this.getProgress(id)

        return {
          id,
          task,
          dates,
          children: this.taskStore.getChildren(id),
          level: this.taskStore.getLevel(id),
          rowIndex,
          isVisible: this.taskStore.isVisible(id),
          isCollapsed: this.taskStore.isCollapsed(id),
          matchesFilter: this.taskStore.matchesFilter(id),
          isCritical: criticalTasks.has(id),
          isRelaxedCritical: this.isRelaxedCritical(id, criticalPath),
          isDelayed: delayedTasks.has(id),
          missesDeadline: missesDeadline(task, dates),
          isLate: isLate(task, this.calendar, today),
          progress,
          slack: slack !== undefined ? slack / MS_PER_DAY : undefined,
          layout: this.layoutEngine.computeTaskLayout(task, rowIndex, dates, progress ?? 0),
        }
      })
  }

  private isRelaxedCritical(taskId: TaskId, criticalPath: ICriticalPathResult | null): boolean {
    if (!criticalPath?.criticalPath.has(taskId)) return false
    return !this.isCriticalTerminalTask(taskId, criticalPath) || this.isLastTaskInProject(taskId)
  }

  private isCriticalTerminalTask(taskId: TaskId, criticalPath: ICriticalPathResult | null): boolean {
    if (this.criticalPathAnalyzer.getConfig().scope === 'project') return false

    const groupId = this.dependencyGraph.getTaskGroupId(taskId) ?? taskId
    const groupCriticalPath = criticalPath?.criticalPathByGroup?.get(groupId) ?? new Set<TaskId>()
    return this.dependencyGraph.getSuccessors(taskId).length === 0 && groupCriticalPath.size === 1
  }

  private isLastTaskInProject(taskId: TaskId): boolean {
    const taskDates = this.taskStore.getTaskDates(taskId)
    const parentSummary = this.taskStore.getParentSummary(taskId)
    const parentSummaryDates = parentSummary != null ? this.taskStore.getTaskDates(parentSummary) : undefined
    return (parentSummaryDates?.endDate.getTime() ?? 0) <= (taskDates?.endDate.getTime() ?? 0)
  }

  private recalculateVisibleDependencies(): void {
    const visibleTaskIds = this.getLayout().visibleRows.map((it) => it.taskId)
    const depIds = new Set<DependencyId>()
    const depTaskIds = new Set<TaskId>()

    for (const taskId of visibleTaskIds) {
      const deps = [...this.dependencyGraph.getPredecessors(taskId), ...this.dependencyGraph.getSuccessors(taskId)]
      for (const dep of deps) {
        depIds.add(dep.id)
        depTaskIds.add(dep.successorId)
        depTaskIds.add(dep.predecessorId)
      }
    }

    const criticalPath = this.getCriticalPath(depTaskIds)
    const criticalTasks = criticalPath?.criticalPath ?? new Set()
    const paths = new Array<IDependencyPath>()

    for (const depId of depIds) {
      const dep = this.dependencyGraph.get(depId)!
      // Both ends need a row to draw between; a collapsed-away endpoint has none.
      if (!this.taskStore.isVisible(dep.predecessorId) || !this.taskStore.isVisible(dep.successorId)) {
        continue
      }

      const path = this.layoutEngine.computeDependencyPath(
        this.taskStore,
        dep,
        criticalTasks.has(dep.predecessorId) && criticalTasks.has(dep.successorId)
      )
      paths.push(path)
    }

    this._visibleDependencies = paths
    this.events.emit('visibleDependencies:changed', {})
  }

  scrollToTask(taskId: TaskId): boolean {
    if (!this.taskStore.isVisible(taskId)) {
      return false
    }

    const dates = this.taskStore.getTaskDates(taskId)!
    const rowIndex = this.taskStore.getIndex(taskId)

    const newViewport = this.virtualization.scrollToTask(rowIndex, dates.startDate, dates.endDate, this._viewport)

    this.setViewport(newViewport)
    return true
  }

  scrollToTaskVertically(taskId: TaskId): boolean {
    if (!this.taskStore.isVisible(taskId)) {
      return false
    }

    this.setViewport(this.virtualization.scrollToTaskVertically(this.taskStore.getIndex(taskId), this._viewport))
    return true
  }

  scrollToDate(date: Date, alignment: 'start' | 'center' | 'end' = 'center'): void {
    const newViewport = this.virtualization.scrollToDate(date, this._viewport, alignment)
    this.setViewport(newViewport)
  }

  scrollToToday(): void {
    this.scrollToDate(new Date(), 'center')
  }

  private getCriticalPath(taskIds: ReadonlySet<TaskId>): ICriticalPathResult | null {
    if (!this.criticalPathAnalyzer.getConfig().enabled) {
      return null
    }

    try {
      return this.criticalPathAnalyzer.analyze(this.dependencyGraph, taskIds)
    } catch {
      // Dangling dependency endpoints (e.g. added before their tasks exist) must not break layout
      return null
    }
  }

  getLayout(): IVirtualizedResult {
    return this._layout
  }

  getTimeline(): TimelineCalculator {
    return this.timeline
  }

  /** In percents. Unknown for milestones, and for summaries without tasks. */
  getProgress(taskId: TaskId): number | undefined {
    const task = this.taskStore.get(taskId)
    if (task?.type === 'task') return task.progress
    return task?.type === 'summary' ? this.summaryProgress.get(taskId) : undefined
  }

  getCalendar(): WorkingCalendar {
    return this.calendar
  }

  getTimelineConfig(): ITimelineConfig {
    return this.timeline.config
  }

  setTimelineConfig(updates: Partial<ITimelineConfig>): void {
    const previousStart = this.timeline.getColumnDate(0)
    this.timeline.updateConfig(updates)
    if (updates.workingDays || updates.holidays || updates.workingHours) {
      this.calendar = new WorkingCalendar(this.timeline.config)
      this.criticalPathAnalyzer.setCalendar(this.calendar)
      this.summaryProgress = new SummaryProgress(this.taskStore, this.calendar)
    }

    this.recalculate()

    this.events.emit('timeline:changed', { config: this.timeline.config })

    if (updates.startDate) {
      // Keep the same dates in view
      this.setViewport({ x: Math.max(0, this._viewport.x + this.timeline.dateToPixel(previousStart)) })
    }
  }

  extendTimelineToTasks(taskIds: readonly TaskId[]): void {
    const { startDate, endDate, unit } = this.timeline.config
    let firstDate = startDate
    let lastDate = endDate
    for (const id of taskIds) {
      const dates = this.taskStore.getTaskDates(id)
      if (dates && dates.startDate < firstDate) firstDate = dates.startDate
      if (dates && dates.endDate > lastDate) lastDate = dates.endDate
    }

    if (firstDate < startDate) {
      const unitsFromStart = this.timeline.getUnitCountBetween(startDate, firstDate)
      this.setTimelineConfig({ startDate: this.timeline.getColumnDate(unitsFromStart - 1) })
    }
    if (lastDate > endDate) {
      this.setTimelineConfig({ endDate: this.timeline.addUnit(lastDate, unit, 1) })
    }
  }

  setZoom(pixelsPerUnit: number): void {
    this.setTimelineConfig({ pixelsPerUnit })
  }

  setTimeScaleUnit(unit: TimeScaleUnit): void {
    this.setTimelineConfig({ unit })
  }

  /** The tasks with `isRelaxedCritical`, also the ones outside of the viewport */
  getCriticalTaskIds(): ReadonlySet<TaskId> {
    const criticalPath = this.getCriticalPath(new Set(this.taskStore.getAll().map(({ id }) => id)))
    const ids = [...(criticalPath?.criticalPath ?? [])]
    return new Set(ids.filter((id) => this.isRelaxedCritical(id, criticalPath)))
  }

  setCriticalPathEnabled(enabled: boolean): void {
    if (this.criticalPathAnalyzer.getConfig().enabled === enabled) {
      return
    }

    this.criticalPathAnalyzer.updateConfig({ enabled })
    this.recalculate()
  }

  setCriticalPathScope(scope: CriticalPathScope): void {
    if (this.criticalPathAnalyzer.getConfig().scope === scope) {
      return
    }

    this.criticalPathAnalyzer.updateConfig({ scope })
    this.recalculate()
  }

  selectTask(taskId: TaskId, multiSelect = false): void {
    this.setDependencySelection(null)

    if (!multiSelect) {
      this._selectedTaskIds.clear()
    }

    this._selectedTaskIds.add(taskId)
    this._selectionAnchor = taskId
    this.events.emit('selection:changed', {})
  }

  selectTaskRange(taskId: TaskId): void {
    this.setDependencySelection(null)

    const anchor = this._selectionAnchor
    if (anchor === null || anchor === taskId) {
      this.selectTask(taskId)
      return
    }

    const anchorIndex = this.taskStore.getIndex(anchor)
    const targetIndex = this.taskStore.getIndex(taskId)

    // Fall back to a single selection if either task is not in the visible list.
    if (anchorIndex < 0 || targetIndex < 0) {
      this.selectTask(taskId)
      return
    }

    const from = Math.min(anchorIndex, targetIndex)
    const to = Math.max(anchorIndex, targetIndex)

    this._selectedTaskIds.clear()
    for (let index = from; index <= to; index++) {
      const id = this.taskStore.getAt(index)
      if (id !== undefined) {
        this._selectedTaskIds.add(id)
      }
    }

    this.events.emit('selection:changed', {})
  }

  deselectTask(taskId: TaskId): void {
    if (!this._selectedTaskIds.has(taskId)) {
      return
    }

    this._selectedTaskIds.delete(taskId)

    if (this._selectionAnchor === taskId) {
      this._selectionAnchor = null
    }

    this.events.emit('selection:changed', {})
  }

  clearSelection(): void {
    if (this._selectedTaskIds.size === 0) {
      return
    }

    this._selectedTaskIds.clear()
    this._selectionAnchor = null
    this.events.emit('selection:changed', {})
  }

  getSelectedTaskIds(): ReadonlySet<TaskId> {
    return this._selectedTaskIds
  }

  selectDependency(dependencyId: DependencyId): void {
    this.clearSelection()
    this.setDependencySelection(dependencyId)
  }

  clearDependencySelection(): void {
    this.setDependencySelection(null)
  }

  getSelectedDependencyId(): DependencyId | null {
    return this._selectedDependencyId
  }

  startEditing(taskId: TaskId): void {
    this._editingTaskId = taskId
    this.events.emit('editing:started', { taskId })
  }

  stopEditing(): void {
    const taskId = this._editingTaskId
    this._editingTaskId = null
    this.events.emit('editing:stopped', { taskId })
  }

  getTaskAtRow(rowIndex: number): Task | undefined {
    const taskId = this.taskStore.getAt(rowIndex)
    return taskId !== undefined ? this.taskStore.get(taskId) : undefined
  }

  getRowHeight(): number {
    return this.virtualization.config.rowHeight
  }

  on<K extends keyof IGanttEventMap>(event: K, handler: (payload: IGanttEventMap[K]) => void): Unsubscribe {
    return this.events.on(event, handler)
  }

  once<K extends keyof IGanttEventMap>(event: K, handler: (payload: IGanttEventMap[K]) => void): Unsubscribe {
    return this.events.once(event, handler)
  }

  off<K extends keyof IGanttEventMap>(event: K, handler: (payload: IGanttEventMap[K]) => void): void {
    this.events.off(event, handler)
  }

  clear(): void {
    this.taskStore.clear()
    this.dependencyGraph.clear()
    this.criticalPathAnalyzer.reset()
    this.summaryProgress = new SummaryProgress(this.taskStore, this.calendar)
    this.clearSelection()
    this.clearDependencySelection()
    this.recalculate()
  }

  private collectRemovedTasks(ids: readonly TaskId[]): readonly IRemovedTask[] {
    const removedIds = new Set(ids)
    return this.taskStore
      .getAll()
      .filter(({ id }) => removedIds.has(id) || this.taskStore.ancestors(id).some((it) => removedIds.has(it)))
      .map((task) => ({ task, afterId: this.taskStore.getPosition(task.id)?.afterId ?? null }))
  }

  private hasDependencyWithNewAncestors(taskId: TaskId, parentId: TaskId): boolean {
    const isInMovedSubtree = (id: TaskId) => id === taskId || this.taskStore.ancestors(id).includes(taskId)

    return [parentId, ...this.taskStore.ancestors(parentId)].some((ancestorId) =>
      [...this.dependencyGraph.getPredecessorIds(ancestorId), ...this.dependencyGraph.getSuccessorIds(ancestorId)].some(
        isInMovedSubtree
      )
    )
  }

  private setDependencySelection(dependencyId: DependencyId | null): void {
    if (this._selectedDependencyId === dependencyId) {
      return
    }
    this._selectedDependencyId = dependencyId
    this.events.emit('dependencySelection:changed', { dependencyId })
  }

  private invalidateTaskCache(taskId: TaskId): void {
    this.summaryProgress.clear(taskId)
    for (const id of [taskId, ...this.taskStore.ancestors(taskId)]) {
      this.criticalPathAnalyzer.clear(id)
    }
  }

  private invalidateDependencyCache(dep: IDependency): void {
    this.criticalPathAnalyzer.clear(dep.predecessorId)
    this.criticalPathAnalyzer.clear(dep.successorId)
  }
}
