import type { GanttController } from '@/controller/GanttController.ts'
import type { IDependency, IDependencyInput, IGanttEventMap, ITaskChange, ITaskInput, Task } from '@/types/index.ts'

import { createHistory, type IHistory, type IHistoryAction, IWritableHistory } from '@/history/history.ts'
import { MS_PER_DAY } from '@/utils/date.ts'

export interface IBoundHistory extends IHistory {
  dispose(): void
}

export function bindHistory(controller: GanttController): IBoundHistory {
  return bindToHistory(controller, createHistory())
}

export function bindToHistory(controller: GanttController, history: IWritableHistory): IBoundHistory {
  const unsubscribes = [
    controller.on('tasks:added', (added) => history.push(addTasksAction(controller, added))),
    controller.on('tasks:updated', ({ change }) => history.push(updateAction(controller, change))),
    controller.on('tasks:removed', (removed) => history.push(removeTasksAction(controller, removed))),
    controller.on('tasks:moved', (move) => {
      if (move.from.parentId !== move.to.parentId || move.from.afterId !== move.to.afterId) {
        history.push(moveAction(controller, move))
      }
    }),
    controller.on('dependencies:added', ({ dependencies }) =>
      history.push(addDependenciesAction(controller, dependencies))
    ),
    controller.on('dependencies:removed', ({ dependencies }) =>
      history.push(removeDependenciesAction(controller, dependencies))
    ),
  ]

  return {
    back: history.back,
    forward: history.forward,
    dispose: () => unsubscribes.forEach((unsubscribe) => unsubscribe()),
  }
}

interface UpdateAction extends IHistoryAction {
  kind: 'updateTask'
  change: ITaskChange
}

const MERGEABLE_FIELDS: readonly (readonly string[])[] = [['startDate', 'endDate', 'date'], ['progress']]

function canMerge(last: ITaskChange, next: ITaskChange): boolean {
  return (
    last.current.id === next.current.id &&
    MERGEABLE_FIELDS.some((fields) => changesOnly(last, fields) && changesOnly(next, fields))
  )
}

function changesOnly({ previous, current }: ITaskChange, fields: readonly string[]): boolean {
  const before: Partial<Record<string, unknown>> = { ...previous }
  return Object.entries(current).every(([field, value]) => fields.includes(field) || before[field] === value)
}

function isUpdateAction(action: IHistoryAction): action is UpdateAction {
  return action.kind === 'updateTask'
}

function updateAction(controller: GanttController, change: ITaskChange): UpdateAction {
  const update = (task: Task) => {
    controller.updateTask(task.id, { ...toTaskInput(task), categoryId: task.categoryId ?? null })
  }
  return {
    kind: 'updateTask',
    change,
    undo: () => update(change.previous),
    redo: () => update(change.current),
    merge: (action: IHistoryAction) => {
      if (isUpdateAction(action) && canMerge(change, action.change)) {
        return updateAction(controller, { previous: change.previous, current: action.change.current })
      }
    },
  }
}

function moveAction(controller: GanttController, { taskId, from, to }: IGanttEventMap['tasks:moved']): IHistoryAction {
  return {
    kind: 'moveTask',
    undo: () => controller.moveTask(taskId, from.parentId, from.afterId),
    redo: () => controller.moveTask(taskId, to.parentId, to.afterId),
  }
}

function addTasksAction(
  controller: GanttController,
  { tasks, afterIds }: IGanttEventMap['tasks:added']
): IHistoryAction {
  return {
    kind: 'addTasks',
    undo: () => controller.removeTasks(tasks.map((task) => task.id)),
    redo: () => {
      if (afterIds) {
        controller.addTasksAfter(tasks.map((task, i) => ({ input: toTaskInput(task), afterId: afterIds[i] ?? null })))
      } else {
        controller.addTasks(tasks.map(toTaskInput))
      }
    },
  }
}

function removeTasksAction(controller: GanttController, removed: IGanttEventMap['tasks:removed']): IHistoryAction {
  return {
    kind: 'removeTasks',
    undo: () => {
      controller.addTasksAfter(removed.tasks.map(({ task, afterId }) => ({ input: toTaskInput(task), afterId })))
      controller.addDependencies(removed.dependencies.map(toDependencyInput))
    },
    redo: () => controller.removeTasks(removed.taskIds),
  }
}

function addDependenciesAction(controller: GanttController, dependencies: readonly IDependency[]): IHistoryAction {
  return {
    kind: 'addDependencies',
    undo: () => controller.removeDependencies(dependencies.map((it) => it.id)),
    redo: () => controller.addDependencies(dependencies.map(toDependencyInput)),
  }
}

function removeDependenciesAction(controller: GanttController, dependencies: readonly IDependency[]): IHistoryAction {
  return {
    kind: 'removeDependencies',
    undo: () => controller.addDependencies(dependencies.map(toDependencyInput)),
    redo: () => controller.removeDependencies(dependencies.map((it) => it.id)),
  }
}

function toTaskInput(task: Task): ITaskInput {
  return task.type === 'milestone' ? { ...task, startDate: task.date } : { ...task }
}

function toDependencyInput(dependency: IDependency): IDependencyInput {
  return { ...dependency, lag: dependency.lag / MS_PER_DAY }
}
