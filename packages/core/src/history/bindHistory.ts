import type { GanttController } from '@/controller/GanttController.ts'
import type {
  IDependency,
  IDependencyInput,
  IGanttEventMap,
  ITaskChange,
  ITaskInput,
  ITaskUpdate,
  Task,
} from '@/types/index.ts'

import { createHistory, type IHistory, type IHistoryAction, IWritableHistory } from '@/history/history.ts'
import { MS_PER_DAY } from '@/utils/date.ts'

export interface IBoundHistory extends IHistory {
  dispose(): void
}

export function bindHistory(controller: GanttController): IBoundHistory {
  return bindToHistory(controller, createHistory())
}

export function bindToHistory(controller: GanttController, history: IWritableHistory<GanttController>): IBoundHistory {
  let batch: IHistoryAction<GanttController>[] | null = null

  const record = (action: IHistoryAction<GanttController>) => {
    if (batch) {
      batch.push(action)
    } else {
      history.push(action)
    }
  }

  const unsubscribes = [
    controller.on('tasks:added', (added) => record(addTasksAction(added))),
    controller.on('tasks:updated', ({ change }) => record(updateAction(change))),
    controller.on('tasks:removed', (removed) => record(removeTasksAction(removed))),
    controller.on('tasks:moved', (move) => {
      if (move.from.parentId !== move.to.parentId || move.from.afterId !== move.to.afterId) {
        record(moveAction(move))
      }
    }),
    controller.on('dependencies:added', ({ dependencies }) => record(addDependenciesAction(dependencies))),
    controller.on('dependencies:removed', ({ dependencies }) => record(removeDependenciesAction(dependencies))),
    controller.on('batch:started', () => {
      batch = []
    }),
    controller.on('batch:finished', () => {
      if (batch && batch.length > 0) {
        history.push(batchAction(batch))
      }
      batch = null
    }),
  ]

  return {
    back: () => history.back(controller),
    forward: () => history.forward(controller),
    dispose: () => unsubscribes.forEach((unsubscribe) => unsubscribe()),
  }
}

interface UpdateAction extends IHistoryAction<GanttController> {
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
  return Object.keys(changedFields(previous, current)).every((field) => fields.includes(field))
}

function changedFields(from: Task, to: Task): ITaskUpdate {
  const before: Partial<Record<string, unknown>> = { ...toTaskUpdate(from) }
  // valueOf() compares dates by time
  return Object.fromEntries(
    Object.entries(toTaskUpdate(to)).filter(([field, value]) => before[field]?.valueOf() !== value?.valueOf())
  )
}

function isUpdateAction(action: IHistoryAction<GanttController>): action is UpdateAction {
  return action.kind === 'updateTask'
}

function updateAction(change: ITaskChange): UpdateAction {
  const { previous, current } = change
  return {
    kind: 'updateTask',
    change,
    undo: (controller: GanttController) => controller.updateTask(current.id, changedFields(current, previous)),
    redo: (controller: GanttController) => controller.updateTask(current.id, changedFields(previous, current)),
    merge: (action: IHistoryAction<GanttController>) => {
      if (isUpdateAction(action) && canMerge(change, action.change)) {
        return updateAction({ previous, current: action.change.current })
      }
    },
  }
}

function batchAction(actions: readonly IHistoryAction<GanttController>[]): IHistoryAction<GanttController> {
  return {
    kind: 'batch',
    undo: (controller: GanttController) => actions.toReversed().forEach((action) => action.undo(controller)),
    redo: (controller: GanttController) => actions.forEach((action) => action.redo(controller)),
  }
}

function moveAction({ taskId, from, to }: IGanttEventMap['tasks:moved']): IHistoryAction<GanttController> {
  return {
    kind: 'moveTask',
    undo: (controller: GanttController) => controller.moveTask(taskId, from.parentId, from.afterId),
    redo: (controller: GanttController) => controller.moveTask(taskId, to.parentId, to.afterId),
  }
}

function addTasksAction({ tasks, afterIds }: IGanttEventMap['tasks:added']): IHistoryAction<GanttController> {
  return {
    kind: 'addTasks',
    undo: (controller: GanttController) => controller.removeTasks(tasks.map((task) => task.id)),
    redo: (controller: GanttController) => {
      if (afterIds) {
        controller.addTasksAfter(tasks.map((task, i) => ({ input: toTaskInput(task), afterId: afterIds[i] ?? null })))
      } else {
        controller.addTasks(tasks.map(toTaskInput))
      }
    },
  }
}

function removeTasksAction(removed: IGanttEventMap['tasks:removed']): IHistoryAction<GanttController> {
  return {
    kind: 'removeTasks',
    undo: (controller: GanttController) => {
      controller.addTasksAfter(removed.tasks.map(({ task, afterId }) => ({ input: toTaskInput(task), afterId })))
      controller.addDependencies(removed.dependencies.map(toDependencyInput))
    },
    redo: (controller: GanttController) => controller.removeTasks(removed.taskIds),
  }
}

function addDependenciesAction(dependencies: readonly IDependency[]): IHistoryAction<GanttController> {
  return {
    kind: 'addDependencies',
    undo: (controller: GanttController) => controller.removeDependencies(dependencies.map((it) => it.id)),
    redo: (controller: GanttController) => controller.addDependencies(dependencies.map(toDependencyInput)),
  }
}

function removeDependenciesAction(dependencies: readonly IDependency[]): IHistoryAction<GanttController> {
  return {
    kind: 'removeDependencies',
    undo: (controller: GanttController) => controller.addDependencies(dependencies.map(toDependencyInput)),
    redo: (controller: GanttController) => controller.removeDependencies(dependencies.map((it) => it.id)),
  }
}

function toTaskInput(task: Task): ITaskInput {
  return task.type === 'milestone' ? { ...task, startDate: task.date } : { ...task }
}

function toTaskUpdate(task: Task): ITaskUpdate {
  return { ...toTaskInput(task), categoryId: task.categoryId ?? null }
}

function toDependencyInput(dependency: IDependency): IDependencyInput {
  return { ...dependency, lag: dependency.lag / MS_PER_DAY }
}
