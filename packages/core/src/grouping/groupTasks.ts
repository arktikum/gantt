import type { Task } from '@/types/index.ts'

import { TaskStore } from '@/core/TaskStore.ts'
import { toTaskInput } from '@/core/toTaskInput.ts'

import { sortNames } from './sortNames.ts'

/**
 * Creates another plan, where the tasks are in groups instead of their summaries.
 * The groups in `order` come first, then the others by name, and the tasks without a group.
 */
export function groupTasks(
  taskStore: TaskStore,
  getGroup: (task: Task) => string | undefined,
  order?: readonly string[]
): TaskStore {
  const groups = new Map<string, Task[]>()
  const ungrouped: Task[] = []
  for (const task of taskStore.getAll()) {
    if (task.type === 'summary') continue

    const name = getGroup(task)
    if (!name) ungrouped.push(task)
    else if (groups.has(name)) groups.get(name)!.push(task)
    else groups.set(name, [task])
  }

  const grouped = new TaskStore()
  for (const name of sortNames(groups.keys(), order)) {
    addGroup(grouped, `group:${name}`, name, groups.get(name)!)
  }
  if (ungrouped.length > 0) addGroup(grouped, 'group', 'No value', ungrouped)
  return grouped
}

function addGroup(taskStore: TaskStore, id: string, name: string, tasks: readonly Task[]): void {
  taskStore.add({ id, name, type: 'summary' })
  taskStore.addMany(tasks.map((task) => ({ ...toTaskInput(task), parentId: id })))
}
