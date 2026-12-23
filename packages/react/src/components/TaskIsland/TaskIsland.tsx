import type { ITaskComputed, TaskId } from '@arktikum/gantt-core'

import { useGantt } from '@/hooks/index.ts'

import styles from './TaskIsland.module.css'

const ISLAND_HEIGHT = 36
const GAP = 8

export interface TaskIslandProps {
  task: ITaskComputed
  offsetX: number
  offsetY: number
  viewportHeight: number
  onFinishedChange?: (taskId: TaskId, finished: boolean) => void
}

export function TaskIsland({ task, offsetX, offsetY, viewportHeight, onFinishedChange }: TaskIslandProps) {
  const controller = useGantt()
  const taskModel = task.task

  if (taskModel.type !== 'task') {
    return null
  }

  const { bar } = task.layout
  const isFinished = taskModel.finished
  const progress = taskModel.progress

  const handleFinishClick = () => {
    controller.updateTask(task.id, { finished: !isFinished })
    onFinishedChange?.(task.id, !isFinished)
  }

  const barLeft = Math.max(0, bar.x - offsetX)

  // Float above the bar, falling back below when there's no room above.
  const aboveTop = bar.y - offsetY - ISLAND_HEIGHT - GAP
  const belowTop = bar.y - offsetY + bar.height + GAP
  const preferredTop = aboveTop >= GAP ? aboveTop : belowTop
  const top = Math.min(preferredTop, viewportHeight - ISLAND_HEIGHT - GAP)

  return (
    <div
      className={styles.anchor}
      style={{ top }}
    >
      {/* Aligns the island to the bar. A margin or padding would stop it from sticking to the right edge. */}
      <div
        className={styles.spacer}
        style={{ width: barLeft }}
      />
      <div
        className={styles.island}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className={`${styles.finishButton} ${isFinished ? styles.finished : ''}`}
          title={isFinished ? 'Mark as not finished' : 'Mark as finished'}
          onClick={handleFinishClick}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path
              d="M3 7.4L5.8 10.2L11 4.6"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <div className={styles.divider} />

        <div className={styles.progressGroup}>
          <input
            className={styles.slider}
            type="range"
            min={0}
            max={100}
            value={progress}
            aria-label="Progress"
            style={{
              background: `linear-gradient(to right, rgba(255, 255, 255, 0.92) 0%, rgba(255, 255, 255, 0.92) ${progress}%, rgba(255, 255, 255, 0.18) ${progress}%)`,
            }}
            onChange={(e) => controller.updateTask(task.id, { progress: Number(e.target.value) })}
          />
          <span className={styles.progressValue}>{progress}%</span>
        </div>
      </div>
    </div>
  )
}
