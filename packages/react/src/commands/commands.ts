import type { TaskId, TaskStore } from '@arktikum/gantt-core'

import { indentTasks, moveTasksDown, moveTasksUp, outdentTasks } from '@arktikum/gantt-core'

import type { Command, CommandContext } from '@/types/command.ts'

const REMOVE_SHORTCUTS = ['Backspace', 'Delete']

/** With a filter, a task could get next to a hidden one */
function withoutFilter(isEnabled: Command['isEnabled']): Command['isEnabled'] {
  return (context) => !context.controller.isFiltered && isEnabled(context)
}

export const indentCommand: Command = {
  name: 'Indent',
  shortcuts: ['Alt+Shift+ArrowRight'],
  isEnabled: withoutFilter(({ taskStore, taskIds }) =>
    taskIds.some((id) => taskStore.getPosition(id)?.afterId != null)
  ),
  run: (context) => showMovedTasks(context, indentTasks(context.controller, context.taskStore, context.taskIds)),
}

export const outdentCommand: Command = {
  name: 'Outdent',
  shortcuts: ['Alt+Shift+ArrowLeft'],
  isEnabled: withoutFilter(({ taskStore, taskIds }) => taskIds.some((id) => taskStore.get(id)?.parentId != null)),
  run: (context) => showMovedTasks(context, outdentTasks(context.controller, context.taskStore, context.taskIds)),
}

export const moveUpCommand: Command = {
  name: 'Move up',
  shortcuts: ['Alt+Shift+ArrowUp'],
  isEnabled: withoutFilter(({ taskStore, taskIds }) =>
    taskIds.some((id) => {
      const previousId = taskStore.getPosition(id)?.afterId ?? null
      return previousId !== null && !taskIds.includes(previousId)
    })
  ),
  run: (context) => showMovedTasks(context, moveTasksUp(context.controller, context.taskStore, context.taskIds)),
}

export const moveDownCommand: Command = {
  name: 'Move down',
  shortcuts: ['Alt+Shift+ArrowDown'],
  isEnabled: withoutFilter(({ taskStore, taskIds }) =>
    taskIds.some((id) => {
      const siblings = taskStore.getSiblings(id)
      const nextId = siblings[siblings.indexOf(id) + 1]
      return nextId !== undefined && !taskIds.includes(nextId)
    })
  ),
  run: (context) => showMovedTasks(context, moveTasksDown(context.controller, context.taskStore, context.taskIds)),
}

export const keepInPlaceCommand: Command = {
  name: 'Keep in place',
  shortcuts: [],
  isEnabled: ({ taskStore, taskIds }) => taskIds.some((id) => taskStore.get(id)?.type !== 'summary'),
  run: ({ controller, taskStore, taskIds }) => {
    const pinned = !areInPlace(taskStore, taskIds)
    controller.updateTasks(new Map(taskIds.map((id) => [id, { pinned }])))
  },
}

const removeTasksCommand: Command = {
  name: 'Remove tasks',
  shortcuts: REMOVE_SHORTCUTS,
  isEnabled: ({ taskIds }) => taskIds.length > 0,
  run: ({ controller, taskIds }) => controller.removeTasks(taskIds),
}

const removeLinkCommand: Command = {
  name: 'Remove link',
  shortcuts: REMOVE_SHORTCUTS,
  isEnabled: ({ controller }) => controller.getSelectedDependencyId() !== null,
  run: ({ controller }) => {
    const linkId = controller.getSelectedDependencyId()
    if (linkId !== null) controller.removeDependency(linkId)
  },
}

export const COMMANDS: readonly Command[] = [
  indentCommand,
  outdentCommand,
  moveUpCommand,
  moveDownCommand,
  removeTasksCommand,
  removeLinkCommand,
]

export function areInPlace(taskStore: TaskStore, taskIds: readonly TaskId[]): boolean {
  return taskIds.every((id) => {
    const task = taskStore.get(id)
    return task?.type === 'summary' || task?.pinned
  })
}

function showMovedTasks({ controller }: CommandContext, [firstId]: readonly TaskId[]): void {
  if (firstId === undefined) return

  if (!controller.getSelectedTaskIds().has(firstId)) controller.selectTask(firstId)
  controller.scrollToTaskVertically(firstId)
}
