import type { TaskListDateFormat } from './dateFormats.ts'

import { DATE_FORMATS } from './dateFormats.ts'

export type TaskListColumn =
  | 'start'
  | 'end'
  | 'duration'
  | 'progress'
  | 'predecessors'
  | 'baselineStart'
  | 'baselineEnd'
  | 'delay'

interface ColumnConfig {
  name: string
  /** Shown in the header */
  title: string
  width: number
}

export const COLUMNS: Record<TaskListColumn, ColumnConfig> = {
  start: { name: 'Start', title: 'Start', width: 72 },
  end: { name: 'End', title: 'End', width: 72 },
  duration: { name: 'Duration', title: 'Duration', width: 80 },
  progress: { name: 'Progress', title: '%', width: 48 },
  predecessors: { name: 'Predecessors', title: 'Predecessors', width: 104 },
  baselineStart: { name: 'Start', title: 'Baseline start', width: 96 },
  baselineEnd: { name: 'End', title: 'Baseline end', width: 92 },
  delay: { name: 'Delay', title: 'Delay', width: 84 },
}

const DATE_COLUMNS: readonly TaskListColumn[] = ['start', 'end', 'baselineStart', 'baselineEnd']
const BASELINE_COLUMNS: readonly TaskListColumn[] = ['baselineStart', 'baselineEnd', 'delay']

export function isBaselineColumn(column: TaskListColumn): boolean {
  return BASELINE_COLUMNS.includes(column)
}

export const ROW_NUMBERS_WIDTH = 28

/** Predecessors are row numbers, so the user needs to see them */
export function hasRowNumbers(columns: readonly TaskListColumn[] = []): boolean {
  return columns.includes('predecessors')
}

/** The width in `COLUMNS` is for the title, and a date can need more */
export function getColumnWidth(column: TaskListColumn, dateFormat: TaskListDateFormat): number {
  const { width } = COLUMNS[column]
  return DATE_COLUMNS.includes(column) ? Math.max(width, DATE_FORMATS[dateFormat].columnWidth) : width
}

export function getColumnsWidth(columns: readonly TaskListColumn[] = [], dateFormat: TaskListDateFormat): number {
  const rowNumbersWidth = hasRowNumbers(columns) ? ROW_NUMBERS_WIDTH : 0
  return columns.reduce((sum, column) => sum + getColumnWidth(column, dateFormat), rowNumbersWidth)
}
