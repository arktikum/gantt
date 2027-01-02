import type { Task } from '@/types/index.ts'

import type { WorkingCalendar } from './WorkingCalendar.ts'

/** The work of the days before `today` has to be done, as in Microsoft Project */
export function isLate(task: Task, calendar: WorkingCalendar, today: Date): boolean {
  if (task.type !== 'task' || task.finished) return false
  if (task.endDate <= today) return task.progress < 100

  const duration = calendar.getWorkingLength(task.startDate, task.endDate)
  const passedTime = calendar.getWorkingLength(task.startDate, today)
  // 33% is enough for a third
  return duration > 0 && task.progress < Math.floor((passedTime * 100) / duration)
}
