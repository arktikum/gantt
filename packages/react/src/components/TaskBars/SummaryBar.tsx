import type { TaskId } from '@arktikum/gantt-core'

import { ITaskComputed } from '@arktikum/gantt-core'
import { memo } from 'react'

import type { ConnectionSide } from '@/hooks/useConnectionDrag.ts'

import { CONNECTOR_ANCHOR_CLASS, ConnectorDot } from '@/components/ConnectorDot/index.ts'
import { useConnectionInteraction } from '@/hooks/useConnectionInteraction.ts'

import styles from './SummaryBar.module.css'

const SUMMARY_BAR_HEIGHT = 6

export interface SummaryBarProps {
  task: ITaskComputed
  offsetX: number
  offsetY: number
  isSelected: boolean
  onClick: (taskId: TaskId, e: React.MouseEvent) => void
  onDoubleClick: (taskId: TaskId) => void
  onConnectionDragStart?: (taskId: TaskId, side: ConnectionSide, clientX: number, clientY: number) => void
  isConnectionTarget?: boolean
  isConnectionDragging?: boolean
  onTargetEnter?: (taskId: TaskId, side: ConnectionSide) => void
  onTargetLeave?: () => void
}

export const SummaryBar = memo(function SummaryBar({
  task,
  offsetX,
  offsetY,
  isSelected,
  onClick,
  onDoubleClick,
  onConnectionDragStart,
  isConnectionTarget,
  isConnectionDragging,
  onTargetEnter,
  onTargetLeave,
}: SummaryBarProps) {
  const classNames = [styles.bar, styles.summaryBar, CONNECTOR_ANCHOR_CLASS]
  if (task.isCritical) classNames.push(styles.critical)
  if (isSelected) classNames.push(styles.selected)
  if (isConnectionTarget) classNames.push(styles.connectionTarget)

  const { handleLeftMouseDown, handleRightMouseDown, handleTargetEnter, handleTargetLeave } = useConnectionInteraction({
    taskId: task.id,
    isConnectionDragging,
    onConnectionDragStart,
    onTargetEnter,
    onTargetLeave,
  })

  return (
    <div
      className={classNames.join(' ')}
      style={{
        left: task.layout.bar.x - offsetX,
        top: task.layout.bar.y - offsetY + (task.layout.bar.height - SUMMARY_BAR_HEIGHT) / 2,
        width: task.layout.bar.width,
        height: SUMMARY_BAR_HEIGHT,
      }}
      onClick={(e) => onClick(task.id, e)}
      onDoubleClick={(e) => {
        e.stopPropagation()
        onDoubleClick(task.id)
      }}
      onMouseLeave={handleTargetLeave}
      onMouseEnter={handleTargetEnter}
      onMouseMove={handleTargetEnter}
    >
      <div
        className={styles.progress}
        style={{ width: task.layout.bar.progressWidth }}
      />
      <ConnectorDot
        side="left"
        withBridge
        onMouseDown={handleLeftMouseDown}
      />
      <ConnectorDot
        side="right"
        withBridge
        onMouseDown={handleRightMouseDown}
      />
    </div>
  )
})
