import type { IGanttOptions } from '@/types/index.ts'

import { GanttController } from '@/controller/GanttController.ts'

export function createGantt(options: Partial<IGanttOptions> = {}): GanttController {
  return new GanttController(options)
}

export { createGantt as default }

export { GanttController } from './controller/GanttController.ts'

export type {
  TaskId,
  TaskType,
  ITaskBase,
  ITaskHierarchy,
  ITaskStandard,
  ITaskSummary,
  ITaskMilestone,
  Task,
  ITaskComputed,
  ITaskInput,
  ITaskInsertion,
  ITaskPosition,
  ITaskUpdate,
} from './types/index.ts'

export type { CategoryId, ITaskCategory } from './types/index.ts'

export type {
  IEnumProperty,
  INumberProperty,
  ITaskProperty,
  ITaskPropertyValues,
  ITextProperty,
  TaskPropertyValue,
} from './types/index.ts'

export type { DependencyId, DependencyType, IDependency, IDependencyInput } from './types/index.ts'

export type { TimeScaleUnit, ITimelineConfig, ITimelineReader, ITimelineColumn, IWorkingHours } from './types/index.ts'

export type { IViewport, IVirtualizationConfig, IVisibleRow, IVirtualizedResult } from './types/index.ts'

export type { IBarLayout, ILabelLayout, ITaskLayout, IPoint, IDependencyPath } from './types/index.ts'

export type { IGanttEventMap, IRemovedTask, ITaskChange, Unsubscribe, IEventEmitter } from './types/index.ts'

export type { ITaskPredicate, CriticalPathScope, ICriticalPathConfig, IGanttOptions } from './types/index.ts'

export {
  DEFAULT_TIMELINE_CONFIG,
  DEFAULT_VIRTUALIZATION_CONFIG,
  DEFAULT_CRITICAL_PATH_CONFIG,
  MILESTONE_SIZE,
  MILESTONE_RADIUS,
} from './types/index.ts'

export { TaskStore } from './core/TaskStore.ts'
export { toDependencyInput } from './core/toDependencyInput.ts'
export { toTaskInput } from './core/toTaskInput.ts'
export { missesDeadline } from './core/deadline.ts'
export { DependencyGraph } from './core/DependencyGraph.ts'

export { TimelineCalculator } from './calculations/TimelineCalculator.ts'
export { ConstraintResolver } from './calculations/ConstraintResolver.ts'
export type { IConstraintResult } from './calculations/ConstraintResolver.ts'
export { CriticalPathAnalyzer } from './calculations/CriticalPathAnalyzer.ts'
export type { ICriticalPathResult } from './calculations/CriticalPathAnalyzer.ts'
export { WorkingCalendar } from './calculations/WorkingCalendar.ts'
export { isLate } from './calculations/isLate.ts'

export { LayoutEngine } from './layout/LayoutEngine.ts'
export { routeDependency } from './layout/routeDependency.ts'
export { VirtualizationController } from './layout/VirtualizationController.ts'

export { EventEmitter } from './events/EventEmitter.ts'

export { indentTasks, insertSummary, moveTasksDown, moveTasksUp, outdentTasks } from './outline/index.ts'
export { scheduleTasks, startsTooEarly } from './scheduling/index.ts'
export { getPredecessorsError, getPredecessorsText, setPredecessors } from './predecessors/index.ts'
export { getPropertyValues, isSum } from './properties/index.ts'
export { toCsv, toXlsx } from './export/index.ts'
export { groupTasks, sortNames } from './grouping/index.ts'
export { bindHistory, bindToHistory } from './history/bindHistory.ts'
export type { IBoundHistory } from './history/bindHistory.ts'
export { createHistory } from './history/history.ts'
export type { IHistory, IHistoryAction, IWritableHistory } from './history/history.ts'

export { getDeadlineDay, getLastDay, getToday, isToday, toDay } from './utils/date.ts'
export { GanttError } from './utils/GanttError.ts'
export { invariant } from './utils/invariant.ts'
export { requireNotNull } from './utils/require.ts'
export { LRU } from './utils/lru.ts'
