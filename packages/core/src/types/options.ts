/**
 * Configuration and options type definitions.
 * Provides extension points following Open/Closed principle.
 */

import { DependencyGraph, TaskStore } from '@/core'
import { MS_PER_DAY } from '@/utils/date.ts'

import type { ITaskComputed } from './task.ts'
import type { ITimelineConfig } from './timeline.ts'
import type { IVirtualizationConfig } from './viewport.ts'

export type ITaskComparator = (a: ITaskComputed, b: ITaskComputed) => number

export type ITaskPredicate = (task: ITaskComputed) => boolean

export interface ISortConfig {
  readonly comparator: ITaskComparator
  readonly direction: 'asc' | 'desc'
}

export interface IFilterConfig {
  readonly predicate: ITaskPredicate
}

/** Critical tasks move the end of the whole project, or only the end of their own chain of linked tasks */
export type CriticalPathScope = 'project' | 'chain'

export interface ICriticalPathConfig {
  readonly enabled: boolean
  readonly scope: CriticalPathScope
  readonly slackThreshold: number
}

export interface IGanttOptions {
  readonly timeline?: Partial<ITimelineConfig>
  readonly virtualization?: Partial<IVirtualizationConfig>
  readonly sorting?: ISortConfig
  readonly filtering?: IFilterConfig
  readonly criticalPath?: Partial<ICriticalPathConfig>
  readonly taskStore?: TaskStore
  readonly dependencyGraph?: DependencyGraph
}

export const DEFAULT_TIMELINE_CONFIG: ITimelineConfig = {
  startDate: new Date(),
  endDate: new Date(Date.now() + 90 * MS_PER_DAY),
  unit: 'day',
  pixelsPerUnit: 40,
  workingDays: [1, 2, 3, 4, 5], // Monday-Friday
  holidays: [],
}

/**
 * Default virtualization configuration
 */
export const DEFAULT_VIRTUALIZATION_CONFIG: IVirtualizationConfig = {
  rowHeight: 36,
  overscan: 5,
  headerHeight: 60,
}

/**
 * Default critical path configuration
 */
export const DEFAULT_CRITICAL_PATH_CONFIG: ICriticalPathConfig = {
  enabled: true,
  scope: 'project',
  slackThreshold: 0,
}

export const MILESTONE_SIZE = 16
export const MILESTONE_RADIUS = MILESTONE_SIZE / Math.SQRT2
