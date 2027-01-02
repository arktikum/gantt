import type { ITimeRange } from '@/types/time.ts'

export const MS_PER_HOUR = 60 * 60 * 1000
export const MS_PER_DAY = 24 * MS_PER_HOUR

/** Timeline dates are UTC days, but today is the day in the user's time zone */
export function getToday(): Date {
  const now = new Date()
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
}

export function isToday(date: Date): boolean {
  return sameDay(date, getToday())
}

/** Compares UTC days, which are always 24 hours long */
export function sameDay(dateA: Date, dateB: Date): boolean {
  return Math.floor(dateA.getTime() / MS_PER_DAY) === Math.floor(dateB.getTime() / MS_PER_DAY)
}

/** Like 2024-01-05 */
export function toDay(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/** The end is exclusive: a task until January 6 at 00:00 takes place until January 5 */
export function getLastDay({ startDate, endDate }: ITimeRange): Date {
  return endDate > startDate ? new Date(endDate.getTime() - 1) : endDate
}

/** A deadline is exclusive like the end of a task, so it's shown and edited like the end of the day before it */
export function getDeadlineDay(deadline: Date): ITimeRange {
  return { startDate: new Date(deadline.getTime() - MS_PER_DAY), endDate: deadline }
}
