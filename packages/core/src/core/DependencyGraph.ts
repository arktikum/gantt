/**
 * DependencyGraph - Dependency relationship management with Union-Find grouping
 *
 * Handles dependency storage, validation, and cycle detection.
 * Connected components tracked via Union-Find for O(1) group lookups.
 */

import type { IDependency, IDependencyInput, TaskId } from '@/types/index.ts'

import { DependencyId } from '@/types/dependency.ts'
import { MS_PER_DAY } from '@/utils/date.ts'
import { invariant } from '@/utils/invariant.ts'

export class DependencyGraph {
  private dependencies = new Map<DependencyId, IDependency>()
  private outgoing = new Map<TaskId, Set<DependencyId>>()
  private incoming = new Map<TaskId, Set<DependencyId>>()

  private ufParent = new Map<TaskId, TaskId>()
  private ufRank = new Map<TaskId, number>()
  private groupDeps = new Map<TaskId, Set<DependencyId>>()

  add(input: IDependencyInput): IDependency {
    const id = input.id ?? this.generateId(input)

    invariant(!this.dependencies.has(id), `Dependency with id "${id}" already exists`)
    invariant(
      input.predecessorId !== input.successorId,
      `Cannot create self-referential dependency for task "${input.predecessorId}"`
    )

    const lagDays = input.lag ?? 0
    const dep: IDependency = {
      id,
      predecessorId: input.predecessorId,
      successorId: input.successorId,
      type: input.type ?? 'FS',
      lag: lagDays * MS_PER_DAY,
    }

    if (this.wouldCreateCycle(dep.predecessorId, dep.successorId)) {
      throw new Error(`Adding dependency from "${dep.predecessorId}" to "${dep.successorId}" would create a cycle`)
    }

    this.dependencies.set(id, dep)
    this.indexDependency(dep)
    this.link(dep)

    return dep
  }

  addMany(inputs: readonly IDependencyInput[]): readonly IDependency[] {
    return inputs.map((input) => this.add(input))
  }

  get(id: DependencyId): IDependency | undefined {
    return this.dependencies.get(id)
  }

  getAll(): readonly IDependency[] {
    return Array.from(this.dependencies.values())
  }

  getPredecessors(taskId: TaskId): readonly IDependency[] {
    return this.getDependencies(this.incoming.get(taskId))
  }

  getPredecessorIds(taskId: TaskId): readonly TaskId[] {
    return this.getPredecessors(taskId).map((dep) => dep.predecessorId)
  }

  getSuccessors(taskId: TaskId): readonly IDependency[] {
    return this.getDependencies(this.outgoing.get(taskId))
  }

  getSuccessorIds(taskId: TaskId): readonly TaskId[] {
    return this.getSuccessors(taskId).map((dep) => dep.successorId)
  }

  getGroup(groupId: TaskId): Iterable<DependencyId> {
    return this.groupDeps.get(groupId) ?? []
  }

  getTaskGroupId(taskId: TaskId): TaskId | null {
    if (!this.hasAnyDependency(taskId)) return null
    return this.ufFind(taskId)
  }

  remove(id: DependencyId): boolean {
    const dep = this.dependencies.get(id)
    if (!dep) {
      return false
    }

    const oldRoot = this.ufFind(dep.predecessorId)
    // Capture the whole component before the dependency disappears
    const affectedTasks = this.collectGroupTasks(oldRoot)

    this.unindexDependency(id)
    this.rebuildGroup(oldRoot, affectedTasks)

    return true
  }

  removeByTask(taskId: TaskId): readonly DependencyId[] {
    const oldRoot = this.ufParent.has(taskId) ? this.ufFind(taskId) : null
    const affectedTasks = oldRoot !== null ? this.collectGroupTasks(oldRoot) : new Set<TaskId>()
    const removed = [...(this.outgoing.get(taskId) ?? []), ...(this.incoming.get(taskId) ?? [])]

    for (const id of removed) {
      this.unindexDependency(id)
    }
    this.outgoing.delete(taskId)
    this.incoming.delete(taskId)

    if (removed.length > 0 && oldRoot !== null) this.rebuildGroup(oldRoot, affectedTasks)
    return removed
  }

  hasAnyDependency(taskId: TaskId): boolean {
    return (this.outgoing.get(taskId)?.size ?? 0) > 0 || (this.incoming.get(taskId)?.size ?? 0) > 0
  }

  get size(): number {
    return this.dependencies.size
  }

  clear(): void {
    this.dependencies.clear()
    this.outgoing.clear()
    this.incoming.clear()
    this.ufParent.clear()
    this.ufRank.clear()
    this.groupDeps.clear()
  }

  wouldCreateCycle(predecessorId: TaskId, successorId: TaskId): boolean {
    const visited = new Set<TaskId>()
    const stack = [successorId]

    while (stack.length > 0) {
      const current = stack.pop()!
      if (current === predecessorId) return true
      if (visited.has(current)) continue
      visited.add(current)

      for (const dep of this.getSuccessors(current)) {
        if (!visited.has(dep.successorId)) stack.push(dep.successorId)
      }
    }

    return false
  }

  private getDependencies(ids: ReadonlySet<DependencyId> = new Set()): readonly IDependency[] {
    const dependencies: IDependency[] = []
    for (const id of ids) dependencies.push(this.dependencies.get(id)!)
    return dependencies
  }

  private ufEnsure(taskId: TaskId): void {
    if (!this.ufParent.has(taskId)) {
      this.ufParent.set(taskId, taskId)
      this.ufRank.set(taskId, 0)
    }
  }

  private ufFind(taskId: TaskId): TaskId {
    this.ufEnsure(taskId)
    let current = taskId
    while (this.ufParent.get(current) !== current) {
      const parent = this.ufParent.get(current)!
      this.ufParent.set(current, this.ufParent.get(parent) ?? parent)
      current = parent
    }
    return current
  }

  private ufUnion(rootA: TaskId, rootB: TaskId): TaskId {
    if (rootA === rootB) return rootA

    const rankA = this.ufRank.get(rootA) ?? 0
    const rankB = this.ufRank.get(rootB) ?? 0
    if (rankA < rankB) {
      this.ufParent.set(rootA, rootB)
      return rootB
    }
    this.ufParent.set(rootB, rootA)
    if (rankA === rankB) {
      this.ufRank.set(rootA, rankA + 1)
    }
    return rootA
  }

  private link(dep: IDependency): void {
    const predecessorRoot = this.ufFind(dep.predecessorId)
    const successorRoot = this.ufFind(dep.successorId)
    const root = this.ufUnion(predecessorRoot, successorRoot)
    const group = this.groupDeps.get(root) ?? new Set<DependencyId>()

    if (predecessorRoot !== successorRoot) {
      const loser = root === predecessorRoot ? successorRoot : predecessorRoot
      for (const id of this.groupDeps.get(loser) ?? []) group.add(id)
      this.groupDeps.delete(loser)
    }

    group.add(dep.id)
    this.groupDeps.set(root, group)
  }

  private collectGroupTasks(oldRoot: TaskId): Set<TaskId> {
    const tasks = new Set<TaskId>()
    for (const depId of this.groupDeps.get(oldRoot) ?? []) {
      const dep = this.dependencies.get(depId)
      if (dep) {
        tasks.add(dep.predecessorId)
        tasks.add(dep.successorId)
      }
    }
    return tasks
  }

  private rebuildGroup(oldRoot: TaskId, capturedTasks: ReadonlySet<TaskId>): void {
    const oldDepIds = this.groupDeps.get(oldRoot)
    if (!oldDepIds) return

    // Tasks that only belonged to removed dependencies are gone from `dependencies`,
    // so include the endpoints captured before removal to clear their stale UF roots.
    const affectedTasks = new Set(capturedTasks)
    for (const depId of oldDepIds) {
      const dep = this.dependencies.get(depId)
      if (dep) {
        affectedTasks.add(dep.predecessorId)
        affectedTasks.add(dep.successorId)
      }
    }
    for (const taskId of affectedTasks) {
      this.ufParent.delete(taskId)
      this.ufRank.delete(taskId)
    }
    this.groupDeps.delete(oldRoot)

    // Re-union from remaining deps of affected tasks
    for (const depId of oldDepIds) {
      const dep = this.dependencies.get(depId)
      if (dep) this.link(dep)
    }
  }

  private indexDependency(dep: IDependency): void {
    if (!this.outgoing.has(dep.predecessorId)) {
      this.outgoing.set(dep.predecessorId, new Set())
    }
    this.outgoing.get(dep.predecessorId)!.add(dep.id)

    if (!this.incoming.has(dep.successorId)) {
      this.incoming.set(dep.successorId, new Set())
    }
    this.incoming.get(dep.successorId)!.add(dep.id)
  }

  private unindexDependency(id: DependencyId): void {
    const dep = this.dependencies.get(id)!
    this.outgoing.get(dep.predecessorId)?.delete(id)
    this.incoming.get(dep.successorId)?.delete(id)
    this.dependencies.delete(id)
  }

  /** The id depends only on the dependency itself, so it stays the same when the graph is recreated */
  private generateId({ predecessorId, successorId, type = 'FS', lag = 0 }: IDependencyInput): DependencyId {
    const baseId = JSON.stringify([predecessorId, successorId, type, lag])
    let id = DependencyId(baseId)
    for (let i = 2; this.dependencies.has(id); i++) {
      id = DependencyId(`${baseId}#${i}`)
    }
    return id
  }
}
