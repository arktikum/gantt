import type { Task } from '@/types/index.ts'

import { TaskStore } from '@/core/TaskStore.ts'
import { toTaskInput } from '@/core/toTaskInput.ts'

/** So that "Floor 2" is before "Floor 10" */
const { compare } = new Intl.Collator(undefined, { numeric: true })

/**
 * Creates another plan, where the tasks are in groups instead of their summaries.
 * Tasks without a group are at the end.
 */
export function groupTasks(taskStore: TaskStore, getGroup: (task: Task) => string | undefined): TaskStore {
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
  for (const [name, tasks] of [...groups].sort(([a], [b]) => compare(a, b))) {
    addGroup(grouped, `group:${name}`, name, tasks)
  }
  if (ungrouped.length > 0) addGroup(grouped, 'group', 'No value', ungrouped)
  return grouped
}

function addGroup(taskStore: TaskStore, id: string, name: string, tasks: readonly Task[]): void {
  taskStore.add({ id, name, type: 'summary' })
  taskStore.addMany(tasks.map((task) => ({ ...toTaskInput(task), parentId: id })))
}
