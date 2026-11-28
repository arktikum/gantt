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

  getAll(): readonly Task[] {
    return this.allIds().map((id) => this._items.get(id)!.task)
  }

  allIds(): readonly TaskId[] {
    return this._order.tasks
  }

  set(task: Task) {
    invariant(this._items.has(task.id), 'Task not found in tree')
    this._items.get(task.id)!.task = task
  }

  add(task: Task): TaskId | null  {
    return this.addTask(task)
  }

  addAfter(task: Task, afterId: TaskId): TaskId | null {
    return this.addTask(task, afterId)
  }

  remove(taskId: TaskId): ReadonlyArray<TaskId> {
    const task = this._items.get(taskId)!
    const parent = task.parentId ? this._items.get(task.parentId)! : this._root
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

  private addTask(task: Task, afterId?: TaskId): TaskId | null {
    const parent = task.parentId ? (this._items.get(task.parentId) ?? this._root) : this._root
    const children = parent.children
    const position = !afterId ? children.length : children.indexOf(afterId) + 1
    const prevSibling = afterId ?? (children.length == 0 ? null : children[children.length - 1]!)
    const subtree = prevSibling ? this.collectSubtree(prevSibling, []) : []
    const relativeId = subtree.length > 0 ? subtree[subtree.length - 1]! : parent.id

    children.splice(position, 0, task.id)
    this._items.set(task.id, {
      id: task.id,
      task: task,
      parentId: task.parentId,
      level: parent.level + 1,
      children: [],
    })
    this._order.addAfter(relativeId == ROOT_ID ? undefined : relativeId, task.id)

    return relativeId != ROOT_ID ? relativeId : null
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