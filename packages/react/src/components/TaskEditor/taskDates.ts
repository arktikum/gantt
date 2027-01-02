import type { ITaskComputed } from '@arktikum/gantt-core'

import { getDeadlineDay, getLastDay, toDay } from '@arktikum/gantt-core'

import type { TaskDraft } from './taskDraft.ts'

export const MS_PER_DAY = 24 * 60 * 60 * 1000

export type TaskDates = ITaskComputed['dates']

/** The chart keeps dates in UTC, and form components edit them in the local time */
export function toLocalDate(date: Date): Date {
  return new Date(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    date.getUTCHours(),
    date.getUTCMinutes()
  )
}

export function toUtcDate(date: Date): Date {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes()))
}

export function isMidnight(date: Date): boolean {
  return date.getUTCHours() === 0 && date.getUTCMinutes() === 0
}

export function takesWholeDays({ startDate, endDate }: TaskDates): boolean {
  return isMidnight(startDate) && isMidnight(endDate) && endDate > startDate
}

/** An empty `value` removes the deadline, otherwise it's like in `getNewDate` */
export function getNewDeadline(value: string, deadline: Date | undefined): Date | null {
  if (value === '') return null
  if (!deadline) return new Date(Date.parse(value) + MS_PER_DAY)
  return getNewDate(deadline, getLastDay(getDeadlineDay(deadline)), value)
}

/** `value` is like 2024-01-05, and then the time of the day doesn't change, or like 2024-01-05T14:20 */
export function getNewDate(date: Date, currentDay: Date, value: string): Date {
  if (value.includes('T')) return new Date(`${value}Z`)

  const days = (Date.parse(value) - Date.parse(toDay(currentDay))) / MS_PER_DAY
  return new Date(date.getTime() + days * MS_PER_DAY)
}

/** The end is also set for a milestone, so that it can be turned into a task */
export function applyDraft(dates: TaskDates, draft: TaskDraft): TaskDates {
  const startDate = draft.startDate ?? dates.startDate
  const hasDuration = dates.endDate > dates.startDate
  const endDate = draft.endDate ?? (hasDuration ? dates.endDate : new Date(startDate.getTime() + MS_PER_DAY))
  return { startDate, endDate }
}
