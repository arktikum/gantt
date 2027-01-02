import type { ComponentType } from 'react'

import type { BaselineProps } from '@/components/Baseline/index.ts'
import type { DeadlinesProps } from '@/components/Deadlines/index.ts'
import type { DependenciesProps } from '@/components/Dependencies/index.ts'
import type { GanttChartProps, GanttContainerProps } from '@/components/Gantt/index.ts'
import type { GridProps } from '@/components/Grid/index.ts'
import type { ScrollContainerProps } from '@/components/ScrollContainer/index.ts'
import type { TaskBarsProps } from '@/components/TaskBars/index.ts'
import type { TaskListProps } from '@/components/TaskList/index.ts'
import type { TimelineHeaderProps } from '@/components/TimelineHeader/index.ts'
import type { ToolbarProps } from '@/components/Toolbar/index.ts'

/**
 * Section-level components that can be replaced on a per-instance basis via
 * `<Gantt components={...} />`.
 */
export interface GanttComponents {
  Toolbar?: ComponentType<ToolbarProps>
  TaskList?: ComponentType<TaskListProps>
  TimelineHeader?: ComponentType<TimelineHeaderProps>
  ScrollContainer?: ComponentType<ScrollContainerProps>
  Grid?: ComponentType<GridProps>
  Baseline?: ComponentType<BaselineProps>
  Deadlines?: ComponentType<DeadlinesProps>
  TaskBars?: ComponentType<TaskBarsProps>
  Dependencies?: ComponentType<DependenciesProps>
  Container?: ComponentType<GanttContainerProps>
  Chart?: ComponentType<GanttChartProps>
}
