/**
 * @arktikum/evergantt-react - React UI components for Gantt charts
 *
 * A React library wrapping @arktikum/evergantt-core with virtualized rendering,
 * task bars, dependency lines, and timeline header components.
 *
 * @example
 * ```tsx
 * import { createGantt, TaskStore } from '@arktikum/evergantt-core'
 * import { Gantt } from '@arktikum/evergantt-react'
 * import '@arktikum/evergantt-react/styles.css'
 *
 * const taskStore = new TaskStore()
 * const gantt = createGantt({ taskStore, ... })
 *
 * function App() {
 *   return (
 *     <Gantt controller={gantt} taskStore={taskStore}>
 *       <Gantt.Toolbar />
 *       <Gantt.Container>
 *         <Gantt.TaskList />
 *         <Gantt.Chart>
 *           <Gantt.TimelineHeader />
 *           <Gantt.ScrollContainer>
 *             <Gantt.Grid />
 *             <Gantt.TaskBars />
 *             <Gantt.Dependencies />
 *           </Gantt.ScrollContainer>
 *         </Gantt.Chart>
 *       </Gantt.Container>
 *     </Gantt>
 *   )
 * }
 * ```
 */

// Themes
import '@/styles/theme.css'
import '@/styles/themes/dark.css'

// Components
export {
  ConnectionPreviewLine,
  Dependencies,
  DependencyLine,
  Gantt,
  GanttChart,
  GanttContainer,
  getTaskBarStyle,
  Grid,
  MilestoneMarker,
  ScrollContainer,
  SummaryBar,
  TaskBar,
  TaskBars,
  TaskList,
  TaskListRow,
  TimelineHeader,
  Toolbar,
} from '@/components/index.ts'

export type {
  ConnectionPreviewLineProps,
  DependenciesProps,
  DependencyLineProps,
  GanttChartProps,
  GanttContainerProps,
  GanttProps,
  GridColumnProps,
  GridProps,
  GridRowProps,
  MilestoneMarkerProps,
  ScrollContainerProps,
  SummaryBarProps,
  TaskBarProps,
  TaskBarsProps,
  TaskListProps,
  TaskListRowProps,
  TimelineHeaderCellProps,
  TimelineHeaderGroupProps,
  TimelineHeaderProps,
  ToolbarProps,
} from '@/components/index.ts'

export type { GanttComponents } from '@/types/components.ts'

// Context
export { ConnectionDragProvider, GanttProvider, useConnectionDragContext, useGanttContext } from '@/context/index.ts'
export type {
  ConnectionDragProviderProps,
  GanttContextValue,
  GanttProviderProps,
} from '@/context/index.ts'

// Hooks
export {
  useConnectionDrag,
  useConnectionInteraction,
  useDependencyPaths,
  useDependencySelection,
  useDrag,
  useGantt,
  useLayout,
  useSelection,
  useTaskCreation,
  useTaskEditing,
  useViewport,
  useVisibleTasks,
} from '@/hooks/index.ts'

export type {
  ConnectionDragState,
  ConnectionSide,
  DragState,
  DragType,
  UseConnectionDragResult,
  UseConnectionInteractionOptions,
  UseConnectionInteractionResult,
  UseDependencySelectionResult,
  UseDragResult,
  UseSelectionResult,
  UseTaskCreationResult,
  UseTaskEditingResult,
  UseViewportResult,
} from '@/hooks/index.ts'
