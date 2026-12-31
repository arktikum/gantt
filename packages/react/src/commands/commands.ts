import { indentTasks, outdentTasks } from '@arktikum/gantt-core'

import type { Command } from '@/types/command.ts'

const REMOVE_SHORTCUTS = ['Backspace', 'Delete']

// TODO: show a notification when `indentTasks` throws because of linked tasks
export const indentCommand: Command = {
  name: 'Indent',
  shortcuts: ['Alt+Shift+ArrowRight'],
  isEnabled: ({ taskStore, taskIds }) => taskIds.some((id) => taskStore.getPosition(id)?.afterId != null),
  run: ({ controller, taskStore, taskIds }) => indentTasks(controller, taskStore, taskIds),
}

export const outdentCommand: Command = {
  name: 'Outdent',
  shortcuts: ['Alt+Shift+ArrowLeft'],
  isEnabled: ({ taskStore, taskIds }) => taskIds.some((id) => taskStore.get(id)?.parentId != null),
  run: ({ controller, taskStore, taskIds }) => outdentTasks(controller, taskStore, taskIds),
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

export const COMMANDS: readonly Command[] = [indentCommand, outdentCommand, removeTasksCommand, removeLinkCommand]
