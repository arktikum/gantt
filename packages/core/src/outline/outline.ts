import type { GanttController } from '@/controller/GanttController.ts'
import type { TaskStore } from '@/core/TaskStore.ts'
import type { ITaskPosition, Task, TaskId } from '@/types/index.ts'

import { GanttError } from '@/utils/GanttError.ts'

export function indentTasks(
  controller: GanttController,
  taskStore: TaskStore,
  ids: readonly TaskId[]
): readonly TaskId[] {
  const indent = (id: TaskId): boolean => {
    const parentId = taskStore.getPosition(id)?.afterId ?? null
    if (parentId === null || ids.includes(parentId)) return false

    const afterId = taskStore.getChildren(parentId).at(-1) ?? null
    if (!moveTask(controller, taskStore, id, { parentId, afterId })) return false

    if (taskStore.get(parentId)?.type !== 'summary') {
      controller.updateTask(parentId, { type: 'summary' })
    }
    controller.setCollapsed(parentId, false)
    return true
  }

  return controller.batch(() => getOutermostTasks(taskStore, ids).filter(indent))
}

export function outdentTasks(
  controller: GanttController,
  taskStore: TaskStore,
  ids: readonly TaskId[]
): readonly TaskId[] {
  const outdent = (id: TaskId): boolean => {
    const parentId = taskStore.get(id)?.parentId ?? null
    const parent = parentId !== null ? taskStore.get(parentId) : undefined
    if (!parent) return false

    if (!moveTask(controller, taskStore, id, { parentId: parent.parentId, afterId: parent.id })) return false

    if (parent.type === 'summary' && taskStore.getChildren(parent.id).length === 0) {
      controller.updateTask(parent.id, { type: 'task' })
    }
    return true
  }

  return controller.batch(() => getOutermostTasks(taskStore, ids).toReversed().filter(outdent).toReversed())
}

export function moveTasksUp(
  controller: GanttController,
  taskStore: TaskStore,
  ids: readonly TaskId[]
): readonly TaskId[] {
  const moveUp = (id: TaskId): boolean => {
    const previousId = taskStore.getPosition(id)?.afterId ?? null
    const position = previousId !== null ? taskStore.getPosition(previousId) : undefined
    if (previousId === null || !position || ids.includes(previousId)) return false

    return controller.moveTask(id, position.parentId, position.afterId)
  }

  return controller.batch(() => getOutermostTasks(taskStore, ids).filter(moveUp))
}

export function moveTasksDown(
  controller: GanttController,
  taskStore: TaskStore,
  ids: readonly TaskId[]
): readonly TaskId[] {
  const moveDown = (id: TaskId): boolean => {
    const siblings = taskStore.getSiblings(id)
    const nextId = siblings[siblings.indexOf(id) + 1]
    if (nextId === undefined || ids.includes(nextId)) return false

    return controller.moveTask(id, taskStore.get(id)?.parentId ?? null, nextId)
  }

  return controller.batch(() => getOutermostTasks(taskStore, ids).toReversed().filter(moveDown).toReversed())
}

export function insertSummary(
  controller: GanttController,
  taskStore: TaskStore,
  name: string,
  ids: readonly TaskId[]
): Task {
  return controller.batch(() => {
    const subtasks = getOutermostTasks(taskStore, ids)
    const position = subtasks[0] !== undefined ? taskStore.getPosition(subtasks[0]) : undefined
    const summary = position
      ? controller.addTaskAfter({ name, type: 'summary', parentId: position.parentId }, position.afterId)
      : controller.addTask({ name, type: 'summary' })

    for (const id of subtasks) {
      const afterId = taskStore.getChildren(summary.id).at(-1) ?? null
      moveTask(controller, taskStore, id, { parentId: summary.id, afterId })
    }
    return summary
  })
}

function moveTask(
  controller: GanttController,
  taskStore: TaskStore,
  id: TaskId,
  { parentId, afterId }: ITaskPosition
): boolean {
  const moved = controller.moveTask(id, parentId, afterId)
  if (!moved) {
    const [name, parentName] = [id, parentId].map((it) => it !== null && taskStore.get(it)?.name)
    throw new GanttError(`"${name}" can't be a subtask of "${parentName}", because they are linked`)
  }
  return taskStore.get(id)?.parentId === parentId
}

function getOutermostTasks(taskStore: TaskStore, ids: readonly TaskId[]): readonly TaskId[] {
  const given = new Set(ids)
  return taskStore
    .getAll()
    .map((task) => task.id)
    .filter((id) => given.has(id) && !taskStore.ancestors(id).some((it) => given.has(it)))
}
