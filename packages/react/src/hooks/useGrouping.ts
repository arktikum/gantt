import type { GanttController, ITaskCategory, ITaskProperty, Task, TaskStore } from '@arktikum/gantt-core'

import { createGantt, groupTasks, toDependencyInput } from '@arktikum/gantt-core'
import { useEffect, useLayoutEffect, useReducer, useState } from 'react'

/** A text or an enum property is given by its id, like `property:department` */
export type TaskGrouping = 'status' | `property:${string}`

export interface UseGroupingOptions {
  categories?: readonly ITaskCategory[]
  /** For the order of the groups of an enum property */
  properties?: readonly ITaskProperty[]
}

export interface UseGroupingResult {
  controller: GanttController
  taskStore: TaskStore
}

const NO_CATEGORIES: readonly ITaskCategory[] = []
const NO_PROPERTIES: readonly ITaskProperty[] = []

/**
 * Returns the plan to show: a grouped copy only for viewing, or the given plan if `groupBy` is null.
 * Pass the same `categories` and `properties` in every render, because the copy is created again for new ones.
 */
export function useGrouping(
  controller: GanttController,
  taskStore: TaskStore,
  groupBy: TaskGrouping | null,
  { categories = NO_CATEGORIES, properties = NO_PROPERTIES }: UseGroupingOptions = {}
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
    const groupedStore = groupTasks(
      taskStore,
      (task) => getGroupName(task, groupBy, categories),
      getGroupOrder(groupBy, categories, properties)
    )
    const plan = { controller: createViewController(controller, groupedStore), taskStore: groupedStore }
    setGrouped(plan)
    return () => {
      showSameDates(plan.controller, controller)
      setGrouped(null)
    }
  }, [controller, taskStore, groupBy, categories, properties, version])

  return grouped ?? { controller, taskStore }
}

function createViewController(source: GanttController, taskStore: TaskStore): GanttController {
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
  return controller
}

function getGroupName(task: Task, groupBy: TaskGrouping, categories: readonly ITaskCategory[]): string | undefined {
  if (groupBy === 'status') return categories.find(({ id }) => id === task.categoryId)?.title
  return task.properties?.[getPropertyId(groupBy)]?.toString()
}

function getGroupOrder(
  groupBy: TaskGrouping,
  categories: readonly ITaskCategory[],
  properties: readonly ITaskProperty[]
): readonly string[] | undefined {
  if (groupBy === 'status') return categories.map(({ title }) => title)
  const property = properties.find(({ id }) => id === getPropertyId(groupBy))
  return property?.type === 'enum' ? property.options : undefined
}

function getPropertyId(groupBy: TaskGrouping): string {
  return groupBy.slice('property:'.length)
}

function showSameDates(from: GanttController, to: GanttController): void {
  const { startDate, endDate, unit, pixelsPerUnit } = from.getTimelineConfig()
  to.setTimelineConfig({ startDate, endDate, unit, pixelsPerUnit })
  to.setViewport({ x: from.viewport.x })
}
