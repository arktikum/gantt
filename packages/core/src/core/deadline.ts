import type { Task } from '@/types/index.ts'
import type { ITimeRange } from '@/types/time.ts'

import { MS_PER_DAY } from '@/utils/date.ts'

export function missesDeadline(task: Task, dates: ITimeRange): boolean {
  const latestEnd = getLatestEnd(task, dates)
  return latestEnd !== null && dates.endDate > latestEnd
}

/** The latest end that meets the deadline */
export function getLatestEnd({ type, deadline }: Task, { endDate }: ITimeRange): Date | null {
  if (!deadline) return null

  // A milestone at midnight is on the day that starts, and a deadline at midnight is on the day that ends
  const isOnNextDay = type === 'milestone' && endDate.getTime() % MS_PER_DAY === 0
  return isOnNextDay ? new Date((Math.ceil(deadline.getTime() / MS_PER_DAY) - 1) * MS_PER_DAY) : deadline
}
