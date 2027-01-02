import { TaskList } from '@/core/TaskList.ts'
import { Task, TaskId } from '@/types'
import { invariant } from '@/utils'

type TaskTreeItem = {
  id: TaskId
  task: Task
  parentId: TaskId | null
  level: number
  children: TaskId[]
}

const ROOT_ID: TaskId = '__task_tree_root__'
const ROOT_TASK: Task = {
  id: ROOT_ID,
  type: 'task',
  name: 'Root',
  parentId: null,
  startDate: new Date(),
  endDate: new Date(),
  progress: 0,
  finished: false,
  pinned: false,
}

export class TaskTree {
  private _root: TaskTreeItem = { id: ROOT_ID, task: ROOT_TASK, parentId: null, level: -1, children: [] }
  private _items = new Map<TaskId, TaskTreeItem>()
  private _order = new TaskList()

  get size(): number {
    return this._items.size
  }

  has(taskId: TaskId): boolean {
    return this._items.has(taskId)
  }

  get(taskId: TaskId): Task | undefined {
    return this._items.get(taskId)?.task
  }

  getLevel(taskId: TaskId): number {
    return this._items.get(taskId)?.level ?? 0
  }

  getChildren(taskId: TaskId): readonly TaskId[] {
    return this._items.get(taskId)?.children ?? []
  }

  getRoots(): readonly TaskId[] {
    return this._root.children
  }

  getSiblings(taskId: TaskId): readonly TaskId[] {
    const item = this._items.get(taskId)
    if (!item) return []
    const parent = item.parentId !== null ? this._items.get(item.parentId) : this._root
    return parent ? [...parent.children] : []
  }

  getAll(): readonly Task[] {
    return this.allIds().map((id) => this._items.get(id)!.task)
  }

  allIds(): readonly TaskId[] {
    return this._order.tasks
  }

  getIndex(taskId: TaskId): number {
    return this._order.getIndex(taskId)
  }

  getAt(index: number): TaskId | undefined {
    return this._order.getAt(index)
  }

  set(task: Task) {
    invariant(this._items.has(task.id), 'Task not found in tree')
    this._items.get(task.id)!.task = task
  }

  add(task: Task): TaskId | null {
    return this.addAtPosition(task, this.resolveParent(task).children.length)
  }

  addAfter(task: Task, afterId: TaskId | null): TaskId | null {
    const parent = this.resolveParent(task)
    return this.addAtPosition(task, afterId === null ? 0 : parent.children.indexOf(afterId) + 1)
  }

  addBefore(task: Task, beforeId: TaskId): TaskId | null {
    const parent = this.resolveParent(task)
    return this.addAtPosition(task, parent.children.indexOf(beforeId))
  }

  remove(taskId: TaskId): ReadonlyArray<TaskId> {
    const { task } = this._items.get(taskId)!
    const parent = this.resolveParent(task)
    const index = parent.children.indexOf(taskId)
    invariant(index != -1, 'Task not found in parent')

    const removed = this.collectSubtree(taskId, [])

    parent.children.splice(index, 1)
    this._order.removeAt(this._order.getIndex(taskId), removed.length)
    for (const id of removed) {
      this._items.delete(id)
    }

    return removed
  }

  subtree(taskId: TaskId): ReadonlyArray<TaskId> {
    return this.collectSubtree(taskId, new Array<TaskId>())
  }

  clear() {
    this._items.clear()
    this._order.clear()
    this._root.children.length = 0
  }

  private resolveParent(task: Task): TaskTreeItem {
    if (task.parentId === null) return this._root
    return this._items.get(task.parentId) ?? this._root
  }

  private addAtPosition(task: Task, position: number): TaskId | null {
    const parent = this.resolveParent(task)
    const children = parent.children

    let relativeId: TaskId | null
    let flatIndex: number

    if (position > 0) {
      const prevSibling = children[position - 1]!
      const prevSubtree = this.collectSubtree(prevSibling, [])
      const prevEnd = prevSubtree[prevSubtree.length - 1]!
      relativeId = prevEnd
      flatIndex = this._order.getIndex(prevEnd) + 1
    } else if (parent.id === ROOT_ID) {
      relativeId = null
      flatIndex = 0
    } else {
      relativeId = parent.id
      flatIndex = this._order.getIndex(parent.id) + 1
    }

    children.splice(position, 0, task.id)
    this._items.set(task.id, {
      id: task.id,
      task,
      parentId: task.parentId,
      level: parent.level + 1,
      children: [],
    })

    this._order.addAt(flatIndex, task.id)

    return relativeId
  }

  private collectSubtree(taskId: TaskId, subtree: Array<TaskId>): ReadonlyArray<TaskId> {
    subtree.push(taskId)
    const item = this._items.get(taskId)!
    for (const childId of item.children) {
      this.collectSubtree(childId, subtree)
    }
    return subtree
  }
}
