import type { ITaskProperty } from '@arktikum/gantt-core'

import type { TaskListDateFormat } from './dateFormats.ts'

import { DATE_FORMATS } from './dateFormats.ts'

export type BuiltInColumn =
  | 'start'
  | 'end'
  | 'duration'
  | 'deadline'
  | 'slack'
  | 'progress'
  | 'predecessors'
  | 'baselineStart'
  | 'baselineEnd'
  | 'delay'

/** With the id of the custom property, like `property:cost` */
type PropertyColumn = `${PropertyColumnKind}:${string}`
type PropertyColumnKind = 'property' | 'baselineProperty' | 'overBudget'

export type TaskListColumn = BuiltInColumn | PropertyColumn

interface ColumnConfig {
  name: string
  /** Shown in the header */
  title: string
  width: number
}

const BUILT_IN_COLUMNS: Record<BuiltInColumn, ColumnConfig> = {
  start: { name: 'Start', title: 'Start', width: 72 },
  end: { name: 'End', title: 'End', width: 72 },
  duration: { name: 'Duration', title: 'Duration', width: 80 },
  deadline: { name: 'Deadline', title: 'Deadline', width: 80 },
  slack: { name: 'Slack', title: 'Slack', width: 96 },
  progress: { name: 'Progress', title: '%', width: 48 },
  predecessors: { name: 'Predecessors', title: 'Predecessors', width: 104 },
  baselineStart: { name: 'Start', title: 'Baseline start', width: 96 },
  baselineEnd: { name: 'End', title: 'Baseline end', width: 92 },
  delay: { name: 'Delay', title: 'Delay', width: 84 },
}

const DATE_COLUMNS: readonly TaskListColumn[] = ['start', 'end', 'deadline', 'baselineStart', 'baselineEnd']

export const PLAN_COLUMNS: readonly TaskListColumn[] = [
  'start',
  'end',
  'duration',
  'deadline',
  'slack',
  'progress',
  'predecessors',
]

export function getPropertyColumns(properties: readonly ITaskProperty[]): readonly TaskListColumn[] {
  return properties.map(({ id }) => `property:${id}` as const)
}

/** They compare the plan with its baseline, also the amounts of money */
export function getBaselineColumns(properties: readonly ITaskProperty[]): readonly TaskListColumn[] {
  const moneyColumns = properties
    .filter((property) => property.type === 'number' && property.currency)
    .flatMap(({ id }) => [`baselineProperty:${id}`, `overBudget:${id}`] as const)
  return ['baselineStart', 'baselineEnd', 'delay', ...moneyColumns]
}

export function getAllColumns(properties: readonly ITaskProperty[]): readonly TaskListColumn[] {
  return [...PLAN_COLUMNS, ...getPropertyColumns(properties), ...getBaselineColumns(properties)]
}

export function isPropertyColumn(column: TaskListColumn): column is PropertyColumn {
  return column.includes(':')
}

export function parsePropertyColumn(
  column: PropertyColumn,
  properties: readonly ITaskProperty[]
): { kind: PropertyColumnKind; property: ITaskProperty } {
  const kind = column.slice(0, column.indexOf(':')) as PropertyColumnKind
  const id = column.slice(kind.length + 1)
  return { kind, property: properties.find((property) => property.id === id)! }
}

export function getColumnConfig(column: TaskListColumn, properties: readonly ITaskProperty[]): ColumnConfig {
  if (!isPropertyColumn(column)) return BUILT_IN_COLUMNS[column]

  const { kind, property } = parsePropertyColumn(column, properties)
  const { name } = property
  switch (kind) {
    case 'property':
      return { name, title: name, width: property.type === 'number' ? 104 : 120 }
    case 'baselineProperty':
      return { name, title: `Baseline ${toLowerFirst(name)}`, width: 108 }
    case 'overBudget':
      return { name: `${name} over budget`, title: `${name} over budget`, width: 124 }
  }
}

export const ROW_NUMBERS_WIDTH = 28

/** Predecessors are row numbers, so the user needs to see them */
export function hasRowNumbers(columns: readonly TaskListColumn[] = []): boolean {
  return columns.includes('predecessors')
}

export function getShownColumns(
  columns: readonly TaskListColumn[] | undefined,
  properties: readonly ITaskProperty[],
  hasBaseline: boolean
): readonly TaskListColumn[] | undefined {
  const baselineColumns = hasBaseline ? getBaselineColumns(properties) : []
  const available = new Set([...PLAN_COLUMNS, ...getPropertyColumns(properties), ...baselineColumns])
  return columns?.filter((it) => available.has(it))
}

/** The width in the config is for the title, and a date can need more */
export function getColumnWidth(
  column: TaskListColumn,
  dateFormat: TaskListDateFormat,
  properties: readonly ITaskProperty[]
): number {
  const { width } = getColumnConfig(column, properties)
  return DATE_COLUMNS.includes(column) ? Math.max(width, DATE_FORMATS[dateFormat].columnWidth) : width
}

export function getColumnsWidth(
  columns: readonly TaskListColumn[] = [],
  dateFormat: TaskListDateFormat,
  properties: readonly ITaskProperty[]
): number {
  const rowNumbersWidth = hasRowNumbers(columns) ? ROW_NUMBERS_WIDTH : 0
  return columns.reduce((sum, column) => sum + getColumnWidth(column, dateFormat, properties), rowNumbersWidth)
}

/** Keeps abbreviations like VAT */
function toLowerFirst(name: string): string {
  return name.replace(/^\p{Lu}(?!\p{Lu})/u, (letter) => letter.toLowerCase())
}
