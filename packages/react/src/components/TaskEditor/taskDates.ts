import type { ITaskComputed } from '@arktikum/gantt-core'

type TaskDates = ITaskComputed['dates']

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
