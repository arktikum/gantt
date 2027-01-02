import type { GanttController, IDependencyInput, TaskStore } from '@arktikum/gantt-core'

import { toDependencyInput } from '@arktikum/gantt-core'

/** For a copy of the plan that has only the tasks of `taskStore` */
export function getDependencyInputs(source: GanttController, taskStore: TaskStore): IDependencyInput[] {
  return taskStore
    .getAll()
    .flatMap(({ id }) => source.getPredecessors(id))
    .filter(({ predecessorId }) => taskStore.get(predecessorId))
    .map(toDependencyInput)
}
