import type { ITaskProperty, ITaskUpdate, TaskType, WorkingCalendar } from '@arktikum/gantt-core'

import { getLastDay, isSum, toDay } from '@arktikum/gantt-core'

import { isMidnight, MS_PER_DAY, type TaskDates } from '@/components/TaskEditor/taskDates.ts'

import type { BuiltInColumn, TaskListColumn } from './columns.ts'

import { isPropertyColumn, parsePropertyColumn } from './columns.ts'

const EDITABLE_COLUMNS: Record<TaskType, readonly BuiltInColumn[]> = {
  task: ['start', 'end', 'duration', 'progress', 'predecessors'],
  milestone: ['start', 'predecessors'],
  summary: ['predecessors'],
}

export function isColumnEditable(
  type: TaskType,
  column: TaskListColumn,
  properties: readonly ITaskProperty[]
): boolean {
  if (!isPropertyColumn(column)) return EDITABLE_COLUMNS[type].includes(column)

  const { kind, property } = parsePropertyColumn(column, properties)
  return kind === 'property' && !isSum(property, type)
}

/** In working days, negative when the task ends earlier than it was saved */
export function getDelay(dates: TaskDates, baselineDates: TaskDates, calendar: WorkingCalendar): number {
  const { startDate, endDate } = calendar.toWorkingTime({ startDate: baselineDates.endDate, endDate: dates.endDate })
  return (endDate.getTime() - startDate.getTime()) / MS_PER_DAY
}

/** An end at midnight is the end of the day before, which is returned without a time */
export function getShownEnd(dates: TaskDates): Date {
  return isMidnight(dates.endDate) ? new Date(toDay(getLastDay(dates))) : dates.endDate
}

/** `value` is like 2024-01-05 for the dates, and then the time of the day doesn't change, or like 2024-01-05T14:20 */
export function getColumnUpdate(
  column: Exclude<BuiltInColumn, 'predecessors'>,
  value: string,
  dates: TaskDates,
  calendar: WorkingCalendar
): ITaskUpdate {
  switch (column) {
    case 'start':
      return calendar.moveTo(dates, getNewDate(dates.startDate, dates.startDate, value))
    case 'end': {
      const endDate = getNewDate(dates.endDate, getLastDay(dates), value)
      return endDate > dates.startDate ? { endDate } : {}
    }
    case 'duration': {
      // There is no valid date for a very long duration
      const endDate = calendar.getEndDate(dates.startDate, Number(value))
      return endDate > dates.startDate ? { endDate } : {}
    }
    case 'progress':
      return { progress: Number(value) }
    case 'slack':
    case 'baselineStart':
    case 'baselineEnd':
    case 'delay':
      return {}
  }
}

function getNewDate(date: Date, currentDay: Date, value: string): Date {
  if (value.includes('T')) return new Date(`${value}Z`)

  const days = (Date.parse(value) - Date.parse(toDay(currentDay))) / MS_PER_DAY
  return new Date(date.getTime() + days * MS_PER_DAY)
}
