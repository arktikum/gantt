/**
 * Type exports for @arktikum/gantt-core
 */

// Task types
export type {
  TaskId,
  ITaskBase,
  ITaskHierarchy,
  ITaskStandard,
  ITaskSummary,
  ITaskMilestone,
  Task,
  TaskType,
  ITaskComputed,
  ITaskInput,
  ITaskInsertion,
  ITaskPosition,
  ITaskUpdate,
} from './task.ts'

// Category types
export type { CategoryId, ITaskCategory } from './category.ts'

// Property types
export type {
  INumberProperty,
  ITaskProperty,
  ITaskPropertyValues,
  ITextProperty,
  TaskPropertyValue,
} from './property.ts'

// Dependency types
export type { DependencyType, IDependency, IDependencyInput } from './dependency.ts'

// Timeline types
export type { TimeScaleUnit, ITimelineConfig, ITimelineReader, ITimelineColumn, IWorkingHours } from './timeline.ts'

// Viewport types
export type { IViewport, IVirtualizationConfig, IVisibleRow, IVirtualizedResult } from './viewport.ts'

// Layout types
export type { IBarLayout, ILabelLayout, ITaskLayout, IPoint, IDependencyPath } from './layout.ts'

// Event types
export type { IGanttEventMap, IRemovedTask, ITaskChange, Unsubscribe, IEventEmitter } from './events.ts'

// Options types
export type {
  ITaskComparator,
  ITaskPredicate,
  ISortConfig,
  IFilterConfig,
  CriticalPathScope,
  ICriticalPathConfig,
  IGanttOptions,
} from './options.ts'

// Default configurations
export {
  DEFAULT_TIMELINE_CONFIG,
  DEFAULT_VIRTUALIZATION_CONFIG,
  DEFAULT_CRITICAL_PATH_CONFIG,
  MILESTONE_SIZE,
  MILESTONE_RADIUS,
} from './options.ts'

export { DependencyId } from './dependency.ts'
