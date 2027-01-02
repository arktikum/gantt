/**
 * @arktikum/gantt-react - React UI components for Gantt charts
 *
 * A React library wrapping @arktikum/gantt-core with virtualized rendering,
 * task bars, dependency lines, and timeline header components.
 *
 * @example
 * ```tsx
 * import { createGantt, TaskStore } from '@arktikum/gantt-core'
 * import { Gantt } from '@arktikum/gantt-react'
 * import '@arktikum/gantt-react/styles.css'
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
import '@arktikum/components-react/styles.css'
import '@/styles/theme.css'
import '@/styles/themes/dark.css'

// Components
export {
  Baseline,
  Deadlines,
  ChevronIcon,
  CollapseIcon,
  ConnectionPreviewLine,
  Dependencies,
  DependencyLine,
  ExpandIcon,
  Gantt,
  GanttChart,
  GanttContainer,
  getTaskBarStyle,
  Grid,
  List,
  ListItem,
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
  BaselineProps,
  DeadlinesProps,
  ConnectionPreviewLineProps,
  DependenciesProps,
  DependencyLineProps,
  DropIndicator,
  GanttChartProps,
  GanttContainerProps,
  GanttProps,
  GridProps,
  ListItemId,
  ListItemProps,
  ListProps,
  ListRenderMeta,
  MilestoneMarkerProps,
  ScrollContainerProps,
  SummaryBarProps,
  TaskBarProps,
  TaskBarsProps,
  TaskFilter,
  TaskListColumn,
  TaskListDateFormat,
  TaskListProps,
  TaskListRowProps,
  TimelineHeaderCellProps,
  TimelineHeaderGroupProps,
  TimelineHeaderProps,
  ToolbarProps,
} from '@/components/index.ts'

export type { GanttComponents } from '@/types/components.ts'

// Context
export {
  ConnectionDragProvider,
  GanttProvider,
  TaskListCollapseProvider,
  useConnectionDragContext,
  useGanttContext,
  useTaskListCollapseContext,
} from '@/context/index.ts'
export type {
  ConnectionDragProviderProps,
  GanttContextValue,
  GanttProviderProps,
  TaskListCollapseContextValue,
  TaskListCollapseProviderProps,
} from '@/context/index.ts'

// Hooks
export {
  useConnectionDrag,
  useConnectionInteraction,
  useContentOffset,
  useDependencyPaths,
  useDependencySelection,
  useDrag,
  useGantt,
  useGrouping,
  useLayout,
  useSelection,
  useTaskCreation,
  useTaskEditing,
  useTaskListCollapse,
  useViewport,
  useVisibleTasks,
} from '@/hooks/index.ts'

export type {
  ConnectionDragState,
  ConnectionSide,
  ContentOffset,
  DragState,
  DragType,
  TaskGrouping,
  UseConnectionDragResult,
  UseConnectionInteractionOptions,
  UseConnectionInteractionResult,
  UseDependencySelectionResult,
  UseDragResult,
  UseGroupingOptions,
  UseGroupingResult,
  UseSelectionResult,
  UseTaskCreationResult,
  UseTaskEditingResult,
  UseTaskListCollapseOptions,
  UseTaskListCollapseResult,
  UseViewportResult,
} from '@/hooks/index.ts'

// Print
export { countPrintPages, printGantt } from '@/print/index.ts'
export type { PrintOptions, PrintPageOptions, PrintPaper } from '@/print/index.ts'
