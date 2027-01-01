import type { TaskStore } from '@arktikum/gantt-core'

import { MILESTONE_SIZE } from '@arktikum/gantt-core'

import { useContentOffset, useGantt, useVisibleTasks } from '@/hooks/index.ts'

import styles from './Baseline.module.css'

const BAR_HEIGHT = 4
const BAR_GAP = 1
const MIN_BAR_WIDTH = 4

export interface BaselineProps {
  className?: string
  /** The saved tasks. They are found by id, so the rows always come from the current plan. */
  taskStore: TaskStore
}

/** Shows the saved dates under the task bars */
export function Baseline({ className, taskStore }: BaselineProps) {
  const timeline = useGantt().getTimeline()
  const visibleTasks = useVisibleTasks()
  const { offsetX, offsetY } = useContentOffset()

  return (
    <div className={`${styles.baseline} ${className ?? ''}`}>
      {visibleTasks.map(({ id, layout: { bar } }) => {
        const dates = taskStore.getTaskDates(id)
        if (!dates) return null

        const startX = timeline.dateToPixel(dates.startDate)
        if (taskStore.get(id)?.type === 'milestone') {
          return (
            <div
              key={id}
              className={styles.milestone}
              style={{
                left: startX - offsetX - MILESTONE_SIZE / 2,
                top: bar.y - offsetY + (bar.height - MILESTONE_SIZE) / 2,
                width: MILESTONE_SIZE,
                height: MILESTONE_SIZE,
              }}
            />
          )
        }

        return (
          <div
            key={id}
            className={styles.bar}
            style={{
              left: startX - offsetX,
              top: bar.y - offsetY + bar.height + BAR_GAP,
              width: Math.max(timeline.dateToPixel(dates.endDate) - startX, MIN_BAR_WIDTH),
              height: BAR_HEIGHT,
            }}
          />
        )
      })}
    </div>
  )
}
