import type { DependencyType, GanttController, TaskId } from '@arktikum/gantt-core'
import type { ReactNode } from 'react'

import { TaskStore } from '@arktikum/gantt-core'

import type { BaselineProps } from '@/components/Baseline/index.ts'
import type { DeadlinesProps } from '@/components/Deadlines/index.ts'
import type { DependenciesProps } from '@/components/Dependencies/index.ts'
import type { GridProps } from '@/components/Grid/index.ts'
import type { ScrollContainerProps } from '@/components/ScrollContainer/index.ts'
import type { TaskBarsProps } from '@/components/TaskBars/index.ts'
import type { TaskListProps } from '@/components/TaskList/index.ts'
import type { TimelineHeaderProps } from '@/components/TimelineHeader/index.ts'
import type { ToolbarProps } from '@/components/Toolbar/index.ts'
import type { GanttComponents } from '@/types/components.ts'

import { Baseline } from '@/components/Baseline/index.ts'
import { Deadlines } from '@/components/Deadlines/index.ts'
import { Dependencies } from '@/components/Dependencies/index.ts'
import { Grid } from '@/components/Grid/index.ts'
import { ScrollContainer } from '@/components/ScrollContainer/index.ts'
import { TaskBars } from '@/components/TaskBars/index.ts'
import { TaskList } from '@/components/TaskList/index.ts'
import { TimelineHeader } from '@/components/TimelineHeader/index.ts'
import { Toolbar } from '@/components/Toolbar/index.ts'
import { CONNECTOR_CSS_VARS } from '@/connector.ts'
import { ConnectionDragProvider, GanttProvider, TaskListCollapseProvider, useGanttContext } from '@/context/index.ts'
import { useDependencySelection, useHotkeys, useSelection } from '@/hooks/index.ts'

import type { GanttChartProps } from './GanttChart.tsx'
import type { GanttContainerProps } from './GanttContainer.tsx'

import styles from './Gantt.module.css'
import { GanttChart } from './GanttChart.tsx'
import { GanttContainer } from './GanttContainer.tsx'

export interface GanttProps {
  controller: GanttController
  taskStore: TaskStore
  /**
   * - `'chart'` (by default): only changes on the chart, and dragging of rows in the task list
   * - `true`: also shortcuts for the selection, menus in the task list and editing of its cells
   * - `false`: nothing, the user can only look at the plan
   */
  editable?: boolean | 'chart'
  /** Moves the tasks after a changed one if they would start too early. Turning it on doesn't move anything. */
  autoScheduling?: boolean
  children?: ReactNode
  className?: string
  components?: GanttComponents
  onTaskClick?: (taskId: TaskId) => void
  onTaskDoubleClick?: (taskId: TaskId) => void
  onConnectionCreated?: (predecessorId: TaskId, successorId: TaskId, type: DependencyType) => void
  taskListCollapsible?: boolean
  defaultTaskListCollapsed?: boolean
}

export function Gantt({
  controller,
  taskStore,
  editable,
  autoScheduling,
  children,
  className,
  components,
  onConnectionCreated,
  taskListCollapsible = true,
  defaultTaskListCollapsed = false,
}: GanttProps) {
  return (
    <GanttProvider
      controller={controller}
      taskStore={taskStore}
      editable={editable}
      autoScheduling={autoScheduling}
      components={components}
    >
      <ConnectionDragProvider onConnectionCreated={onConnectionCreated}>
        <TaskListCollapseProvider
          collapsible={taskListCollapsible}
          defaultCollapsed={defaultTaskListCollapsed}
        >
          <GanttRoot className={className}>{children}</GanttRoot>
        </TaskListCollapseProvider>
      </ConnectionDragProvider>
    </GanttProvider>
  )
}

function GanttRoot({ className, children }: { className?: string; children?: ReactNode }) {
  const { chartEditable } = useGanttContext()
  const { selectedTaskIds } = useSelection()
  const { selectedDependencyId } = useDependencySelection()
  const handleKeyDown = useHotkeys()
  const classNames = ['evg-gantt', styles.gantt]
  if (selectedTaskIds.size > 0 || selectedDependencyId !== null) classNames.push('has-selected')
  if (!chartEditable) classNames.push('view-only')
  if (className) classNames.push(className)

  return (
    <div
      className={classNames.join(' ')}
      style={CONNECTOR_CSS_VARS}
      tabIndex={-1}
      onKeyDown={handleKeyDown}
    >
      {children}
    </div>
  )
}

function SlottedContainer(props: GanttContainerProps) {
  const { components } = useGanttContext()
  const Comp = components?.Container ?? GanttContainer
  return <Comp {...props} />
}

function SlottedChart(props: GanttChartProps) {
  const { components } = useGanttContext()
  const Comp = components?.Chart ?? GanttChart
  return <Comp {...props} />
}

function SlottedToolbar(props: ToolbarProps) {
  const { components } = useGanttContext()
  const Comp = components?.Toolbar ?? Toolbar
  return <Comp {...props} />
}

function SlottedTaskList(props: TaskListProps) {
  const { components } = useGanttContext()
  const Comp = components?.TaskList ?? TaskList
  return <Comp {...props} />
}

function SlottedTimelineHeader(props: TimelineHeaderProps) {
  const { components } = useGanttContext()
  const Comp = components?.TimelineHeader ?? TimelineHeader
  return <Comp {...props} />
}

function SlottedScrollContainer(props: ScrollContainerProps) {
  const { components } = useGanttContext()
  const Comp = components?.ScrollContainer ?? ScrollContainer
  return <Comp {...props} />
}

function SlottedGrid(props: GridProps) {
  const { components } = useGanttContext()
  const Comp = components?.Grid ?? Grid
  return <Comp {...props} />
}

function SlottedBaseline(props: BaselineProps) {
  const { components } = useGanttContext()
  const Comp = components?.Baseline ?? Baseline
  return <Comp {...props} />
}

function SlottedDeadlines(props: DeadlinesProps) {
  const { components } = useGanttContext()
  const Comp = components?.Deadlines ?? Deadlines
  return <Comp {...props} />
}

function SlottedTaskBars(props: TaskBarsProps) {
  const { components } = useGanttContext()
  const Comp = components?.TaskBars ?? TaskBars
  return <Comp {...props} />
}

function SlottedDependencies(props: DependenciesProps) {
  const { components } = useGanttContext()
  const Comp = components?.Dependencies ?? Dependencies
  return <Comp {...props} />
}

Gantt.Container = SlottedContainer
Gantt.Chart = SlottedChart
Gantt.Toolbar = SlottedToolbar
Gantt.TaskList = SlottedTaskList
Gantt.TimelineHeader = SlottedTimelineHeader
Gantt.ScrollContainer = SlottedScrollContainer
Gantt.Grid = SlottedGrid
Gantt.Baseline = SlottedBaseline
Gantt.Deadlines = SlottedDeadlines
Gantt.TaskBars = SlottedTaskBars
Gantt.Dependencies = SlottedDependencies
