import type { GanttController, ITaskCategory, Task, TaskStore } from '@arktikum/gantt-core'

import { createGantt, groupTasks, toDependencyInput } from '@arktikum/gantt-core'
import { useEffect, useLayoutEffect, useReducer, useState } from 'react'

/** A text property is given by its id, like `property:department` */
export type TaskGrouping = 'status' | `property:${string}`

export interface UseGroupingResult {
  controller: GanttController
  taskStore: TaskStore
}

const NO_CATEGORIES: readonly ITaskCategory[] = []

/**
 * Returns the plan to show: a grouped copy only for viewing, or the given plan if `groupBy` is null.
 * Pass the same `categories` in every render, because the copy is created again for new ones.
 */
export function useGrouping(
  controller: GanttController,
  taskStore: TaskStore,
  groupBy: TaskGrouping | null,
  categories = NO_CATEGORIES
): UseGroupingResult {
  const [grouped, setGrouped] = useState<UseGroupingResult | null>(null)
  const [version, update] = useReducer((x: number) => x + 1, 0)

  useEffect(() => {
    if (!groupBy) return
    const unsubscribes = [
      controller.on('tasks:added', update),
      controller.on('tasks:updated', update),
      controller.on('tasks:removed', update),
      controller.on('tasks:moved', update),
      controller.on('dependencies:added', update),
      controller.on('dependencies:removed', update),
    ]
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe())
  }, [controller, groupBy])

  // Before the browser paints, so that the user doesn't see the plan without groups in between
  useLayoutEffect(() => {
    if (!groupBy) return
    const plan = createGroupedPlan(controller, taskStore, (task) => getGroupName(task, groupBy, categories))
    setGrouped(plan)
    return () => {
      showSameDates(plan.controller, controller)
      setGrouped(null)
    }
  }, [controller, taskStore, groupBy, categories, version])

  return grouped ?? { controller, taskStore }
}

function createGroupedPlan(
  source: GanttController,
  sourceStore: TaskStore,
  getGroup: (task: Task) => string | undefined
): UseGroupingResult {
  const taskStore = groupTasks(sourceStore, getGroup)
  const controller = createGantt({
    taskStore,
    timeline: source.getTimelineConfig(),
    virtualization: { rowHeight: source.getRowHeight() },
    // The links of the summaries are missing here, so it could be wrong
    criticalPath: { enabled: false },
  })
  controller.addDependencies(
    taskStore
      .getAll()
      .flatMap(({ id }) => source.getPredecessors(id))
      .filter(({ predecessorId }) => taskStore.get(predecessorId))
      .map(toDependencyInput)
  )
  controller.setViewport({ ...source.viewport, y: 0 })
  return { controller, taskStore }
}

function getGroupName(task: Task, groupBy: TaskGrouping, categories: readonly ITaskCategory[]): string | undefined {
  if (groupBy === 'status') return categories.find(({ id }) => id === task.categoryId)?.title
  return task.properties?.[groupBy.slice('property:'.length)]?.toString()
}

function showSameDates(from: GanttController, to: GanttController): void {
  const { startDate, endDate, unit, pixelsPerUnit } = from.getTimelineConfig()
  to.setTimelineConfig({ startDate, endDate, unit, pixelsPerUnit })
  to.setViewport({ x: from.viewport.x })
}
