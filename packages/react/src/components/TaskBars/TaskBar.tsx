import type { TaskId } from '@arktikum/gantt-core'

import { ITaskComputed } from '@arktikum/gantt-core'
import { memo } from 'react'

import type { ConnectionSide } from '@/hooks/useConnectionDrag.ts'
import type { DragType } from '@/hooks/useDrag.ts'

import { CONNECTOR_ANCHOR_CLASS, ConnectorDot } from '@/components/ConnectorDot/index.ts'
import { CONNECTOR_GAP, CONNECTOR_SIZE } from '@/connector.ts'
import { useConnectionInteraction } from '@/hooks/useConnectionInteraction.ts'

import styles from './TaskBar.module.css'

/** Below this width the two resize grips would crowd the bar, so they stay hidden. */
const MIN_WIDTH_FOR_GRIPS = 24

export interface TaskBarProps {
  task: ITaskComputed
  offsetX: number
  offsetY: number
  isSelected: boolean
  warning?: string
  onClick: (taskId: TaskId, e: React.MouseEvent) => void
  onDoubleClick: (taskId: TaskId) => void
  onDragStart?: (taskId: TaskId, type: DragType, clientX: number) => void
  isDragging?: boolean
  onConnectionDragStart?: (taskId: TaskId, side: ConnectionSide, clientX: number, clientY: number) => void
  isConnectionTarget?: boolean
  isConnectionDragging?: boolean
  onTargetEnter?: (taskId: TaskId, side: ConnectionSide) => void
  onTargetLeave?: () => void
}

export const TaskBar = memo(function TaskBar({
  task,
  offsetX,
  offsetY,
  isSelected,
  warning,
  onClick,
  onDoubleClick,
  onDragStart,
  isDragging,
  onConnectionDragStart,
  isConnectionTarget,
  isConnectionDragging,
  onTargetEnter,
  onTargetLeave,
}: TaskBarProps) {
  const isFinished = task.task.type === 'task' && task.task.finished

  const classNames = [styles.bar, styles.taskBar, CONNECTOR_ANCHOR_CLASS]
  if (isFinished) classNames.push(styles.finished)
  if (task.isRelaxedCritical) classNames.push(styles.critical)
  if (isSelected) classNames.push(styles.selected)
  if (isDragging) classNames.push(styles.dragging)
  if (warning) classNames.push(styles.warning)
  if (isConnectionTarget) classNames.push(styles.connectionTarget)
  if (task.layout.bar.width < MIN_WIDTH_FOR_GRIPS) classNames.push(styles.narrow)

  const { handleLeftMouseDown, handleRightMouseDown, handleTargetEnter, handleTargetLeave } = useConnectionInteraction({
    taskId: task.id,
    isConnectionDragging,
    onConnectionDragStart,
    onTargetEnter,
    onTargetLeave,
  })

  const handleMouseDown = (type: DragType) => (e: React.MouseEvent) => {
    e.stopPropagation()
    onDragStart?.(task.id, type, e.clientX)
  }

  return (
    <div
      className={classNames.join(' ')}
      title={warning}
      style={{
        left: task.layout.bar.x - offsetX,
        top: task.layout.bar.y - offsetY,
        width: task.layout.bar.width,
        height: task.layout.bar.height,
      }}
      onClick={(e) => onClick(task.id, e)}
      onDoubleClick={(e) => {
        e.stopPropagation()
        onDoubleClick(task.id)
      }}
      onMouseDown={handleMouseDown('move')}
      onMouseEnter={handleTargetEnter}
      onMouseMove={handleTargetEnter}
      onMouseLeave={handleTargetLeave}
    >
      {/* Left resize handle */}
      <div
        className={`${styles.resizeHandle} ${styles.left}`}
        onMouseDown={handleMouseDown('resize-start')}
      />

      <ConnectorDot
        side="left"
        onMouseDown={handleLeftMouseDown}
      />

      {!isFinished && (
        <div className={styles.progressClip}>
          <div
            className={styles.progress}
            style={{ width: task.layout.bar.progressWidth }}
          />
        </div>
      )}
      {task.layout.label.position === 'inside' && (
        <span
          className={`${styles.label} ${styles.inside}`}
          style={{ maxWidth: task.layout.label.maxWidth }}
        >
          {task.task.name}
        </span>
      )}

      {task.layout.label.position === 'outside-right' && (
        <span
          className={`${styles.label} ${styles.outside}`}
          style={{
            left: task.layout.bar.width + CONNECTOR_SIZE + CONNECTOR_GAP * 2,
            maxWidth: task.layout.label.maxWidth,
          }}
        >
          {task.task.name}
        </span>
      )}

      {/* Right connector dot */}
      <ConnectorDot
        side="right"
        onMouseDown={handleRightMouseDown}
      />

      {/* Right resize handle */}
      <div
        className={`${styles.resizeHandle} ${styles.right}`}
        onMouseDown={handleMouseDown('resize-end')}
      />
    </div>
  )
})
