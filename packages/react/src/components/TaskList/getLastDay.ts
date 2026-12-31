import type { ITaskComputed } from '@arktikum/gantt-core'

/** The end is exclusive: a task until January 6 at 00:00 takes place until January 5 */
export function getLastDay({ startDate, endDate }: ITaskComputed['dates']): Date {
  return endDate > startDate ? new Date(endDate.getTime() - 1) : endDate
}
