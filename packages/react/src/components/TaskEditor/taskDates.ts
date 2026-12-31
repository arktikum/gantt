import type { ITaskComputed } from '@arktikum/gantt-core'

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

/** The end is also set for a milestone, so that it can be turned into a task */
export function applyDraft(dates: TaskDates, draft: TaskDraft): TaskDates {
  const startDate = draft.startDate ?? dates.startDate
  const hasDuration = dates.endDate > dates.startDate
  const endDate = draft.endDate ?? (hasDuration ? dates.endDate : new Date(startDate.getTime() + MS_PER_DAY))
  return { startDate, endDate }
}

/** Moves the start and keeps the duration */
export function moveDates({ startDate, endDate }: TaskDates, newStartDate: Date): TaskDates {
  return {
    startDate: newStartDate,
    endDate: new Date(newStartDate.getTime() + endDate.getTime() - startDate.getTime()),
  }
}
