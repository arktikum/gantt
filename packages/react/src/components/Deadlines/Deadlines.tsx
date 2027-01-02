import { getDeadlineDay, getLastDay } from '@arktikum/gantt-core'

import { formatDate } from '@/components/TaskList/dateFormats.ts'
import { useContentOffset, useGantt, useVisibleTasks } from '@/hooks/index.ts'

import styles from './Deadlines.module.css'

/** How much a pin is longer than the bar at each end */
const OVERHANG = 3

export interface DeadlinesProps {
  className?: string
}

/** Marks the deadlines of the tasks, red if a task ends later */
export function Deadlines({ className }: DeadlinesProps) {
  const timeline = useGantt().getTimeline()
  const visibleTasks = useVisibleTasks()
  const { offsetX, offsetY } = useContentOffset()

  return (
    <div className={`${styles.deadlines} ${className ?? ''}`}>
      {visibleTasks.map(({ id, task: { deadline }, missesDeadline, layout: { bar } }) => {
        if (!deadline) return null

        const date = formatDate(getLastDay(getDeadlineDay(deadline)), 'short')
        return (
          <div
            key={id}
            className={missesDeadline ? styles.missed : styles.deadline}
            title={missesDeadline ? `Missed deadline: ${date}` : `Deadline: ${date}`}
            style={{
              left: timeline.dateToPixel(deadline) - offsetX,
              top: bar.y - offsetY - OVERHANG,
              height: bar.height + 2 * OVERHANG,
            }}
          />
        )
      })}
    </div>
  )
}
