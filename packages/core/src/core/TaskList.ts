import { TaskId } from '@/types'
import { invariant } from '@/utils'

export class TaskList {
  private readonly _tasks = new Array<TaskId>()
  private readonly _taskIndexes = new Map<TaskId, number>()

  get tasks(): readonly TaskId[] {
    return this._tasks
  }

  get size(): number {
    return this._tasks.length
  }

  has(taskId: TaskId): boolean {
    return this._taskIndexes.has(taskId)
  }

  getAt(index: number): TaskId | undefined {
    return this._tasks[index]
  }

  getIndex(taskId: TaskId): number {
    return this._taskIndexes.get(taskId) ?? -1
  }

  add(...taskIds: TaskId[]) {
    const start = this._tasks.length
    this._tasks.push(...taskIds)
    this.updateIndexes(start)
  }

  addAfter(afterId?: TaskId, ...taskIds: TaskId[]) {
    const position = afterId !== undefined ? this._taskIndexes.get(afterId)! : this._tasks.length - 1
    this.addAt(position + 1, ...taskIds)
  }

  addAt(index: number, ...taskIds: TaskId[]) {
    this._tasks.splice(index, 0, ...taskIds)
    if (taskIds.length > 0) {
      this.updateIndexes(index)
    }
  }

  removeAfter(afterId: TaskId, count: number) {
    const index = this._taskIndexes.get(afterId)
    invariant(index != undefined, 'Task not found in list')
    this.removeAt(index + 1, count)
  }

  removeAt(index: number, count: number) {
    for (const taskId of this._tasks.splice(index, count)) {
      this._taskIndexes.delete(taskId)
    }

    if (count > 0) {
      this.updateIndexes(index)
    }
  }

  clear() {
    this._tasks.length = 0
    this._taskIndexes.clear()
  }

  private updateIndexes(index: number) {
    for (let i = index; i < this._tasks.length; i++) {
      const taskId = this._tasks[i]!
      this._taskIndexes.set(taskId, i)
    }
  }
}
