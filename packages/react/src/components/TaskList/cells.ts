import type { ITaskComputed, ITaskProperty, Task, TaskPropertyValue } from '@arktikum/gantt-core'

import { getDeadlineDay, toDay } from '@arktikum/gantt-core'

import type { PropertyValues } from '@/hooks/usePropertyValues.ts'

import type { BuiltInColumn, TaskListColumn } from './columns.ts'
import type { TaskListDateFormat } from './dateFormats.ts'

import { isPropertyColumn, parsePropertyColumn } from './columns.ts'
import { getShownEnd } from './columnValues.ts'
import { formatDate, showsTime } from './dateFormats.ts'
import { formatChange, formatNumber } from './numberFormats.ts'

const DURATION_OPTIONS = {
  style: 'unit',
  unit: 'day',
  unitDisplay: 'long',
  maximumFractionDigits: 2,
  signDisplay: 'negative',
} as const
const DURATION_FORMAT = new Intl.NumberFormat(undefined, DURATION_OPTIONS)
const DELAY_FORMAT = new Intl.NumberFormat(undefined, { ...DURATION_OPTIONS, signDisplay: 'exceptZero' })
const FULL_DATE_FORMAT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })

export interface CellSource {
  task: Task
  dates: ITaskComputed['dates']
  duration: number
  missesDeadline?: boolean
  isLate?: boolean
  slack?: number
  progress?: number
  predecessors: string
  baselineDates?: ITaskComputed['dates']
  delay?: number
  dateFormat: TaskListDateFormat
  properties: readonly ITaskProperty[]
  propertyValues?: PropertyValues
  baselinePropertyValues?: PropertyValues
}

export interface CellInput {
  type: 'date' | 'datetime-local' | 'number' | 'text' | 'enum'
  value: string
  step?: 'any'
  options?: readonly string[]
  /** An empty input clears the value, otherwise it's ignored */
  isOptional?: boolean
}

export interface Cell {
  text?: string
  title?: string
  /** Worse than the plan, the baseline or the deadline */
  isLate?: boolean
  /** For the columns that can be edited */
  input?: CellInput
}

export function getCell(column: TaskListColumn, source: CellSource): Cell {
  if (!isPropertyColumn(column)) return getBuiltInCell(column, source)

  const { kind, property } = parsePropertyColumn(column, source.properties)
  const value = source.propertyValues?.get(property.id)?.get(source.task.id)
  const baselineValue = source.baselinePropertyValues?.get(property.id)?.get(source.task.id)
  switch (kind) {
    case 'property':
      return {
        ...getPropertyCell(property, value),
        input: {
          type: property.type,
          value: String(value ?? ''),
          step: 'any',
          options: property.type === 'enum' ? property.options : undefined,
          isOptional: true,
        },
      }
    case 'baselineProperty':
      return getPropertyCell(property, baselineValue)
    case 'overBudget':
      return getOverBudgetCell(property, value, baselineValue)
  }
}

function getBuiltInCell(column: BuiltInColumn, source: CellSource): Cell {
  const {
    task,
    dates,
    duration,
    missesDeadline,
    isLate,
    slack,
    progress,
    predecessors,
    baselineDates,
    delay,
    dateFormat,
  } = source
  switch (column) {
    case 'start':
      return getDateCell(dates.startDate, dateFormat)
    case 'end':
      return getDateCell(getShownEnd(dates), dateFormat)
    case 'duration':
      return {
        text: task.type === 'milestone' ? undefined : DURATION_FORMAT.format(duration),
        input: { type: 'number', value: String(Number(duration.toFixed(2))), step: 'any' },
      }
    case 'deadline': {
      if (!task.deadline) return { input: { type: 'date', value: '', isOptional: true } }
      const cell = getDateCell(getShownEnd(getDeadlineDay(task.deadline)), dateFormat)
      return { ...cell, input: { ...cell.input, isOptional: true }, isLate: missesDeadline }
    }
    case 'slack':
      return slack === undefined ? {} : { text: DURATION_FORMAT.format(slack) }
    case 'progress':
      return progress === undefined
        ? {}
        : { text: `${progress}%`, isLate, input: { type: 'number', value: String(progress) } }
    case 'predecessors':
      return { text: predecessors, title: predecessors, input: { type: 'text', value: predecessors, isOptional: true } }
    case 'baselineStart':
      return baselineDates ? getDateCell(baselineDates.startDate, dateFormat) : {}
    case 'baselineEnd':
      return baselineDates ? getDateCell(getShownEnd(baselineDates), dateFormat) : {}
    case 'delay':
      return delay === undefined ? {} : { text: DELAY_FORMAT.format(delay), isLate: delay > 0 }
  }
}

function getDateCell(date: Date, dateFormat: TaskListDateFormat): Cell & { input: CellInput } {
  return {
    text: formatDate(date, dateFormat),
    title: FULL_DATE_FORMAT.format(date),
    input: showsTime(date, dateFormat)
      ? { type: 'datetime-local', value: toMinutes(date) }
      : { type: 'date', value: toDay(date) },
  }
}

function getPropertyCell(property: ITaskProperty, value: TaskPropertyValue | undefined): Cell {
  const text = typeof value === 'number' ? formatNumber(value, getCurrency(property)) : value
  return { text, title: text }
}

/** A task that isn't in the baseline is completely over the budget, so the changes add up to the one of the summary */
function getOverBudgetCell(
  property: ITaskProperty,
  value?: TaskPropertyValue,
  baselineValue?: TaskPropertyValue
): Cell {
  if (value === undefined && baselineValue === undefined) return {}

  const change = Number((Number(value ?? 0) - Number(baselineValue ?? 0)).toFixed(2))
  const text = formatChange(change, getCurrency(property))
  return { text, title: text, isLate: change > 0 }
}

function getCurrency(property: ITaskProperty): string | undefined {
  return property.type === 'number' ? property.currency : undefined
}

/** Like 2024-01-05T14:20 */
function toMinutes(date: Date): string {
  return date.toISOString().slice(0, 16)
}
