import { isMidnight } from '@/components/TaskEditor/taskDates.ts'

export type TaskListDateFormat = 'short' | 'numeric' | 'dateTime'

interface DateFormatConfig {
  name: string
  columnWidth: number
}

export const DATE_FORMATS: Record<TaskListDateFormat, DateFormatConfig> = {
  short: { name: 'Short date', columnWidth: 72 },
  numeric: { name: 'Numeric date', columnWidth: 88 },
  dateTime: { name: 'Date and time', columnWidth: 160 },
}

const NUMERIC_OPTIONS = { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC' } as const
const SHORT = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
const NUMERIC = new Intl.DateTimeFormat(undefined, NUMERIC_OPTIONS)
const DATE_TIME = new Intl.DateTimeFormat(undefined, { ...NUMERIC_OPTIONS, hour: '2-digit', minute: '2-digit' })

/** Midnight is the edge of a whole day, so it has no time to show */
export function showsTime(date: Date, format: TaskListDateFormat): boolean {
  return format === 'dateTime' && !isMidnight(date)
}

export function formatDate(date: Date, format: TaskListDateFormat): string {
  if (format === 'short') return SHORT.format(date)
  return (showsTime(date, format) ? DATE_TIME : NUMERIC).format(date)
}
