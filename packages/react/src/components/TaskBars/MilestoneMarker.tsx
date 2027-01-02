import type { TaskId } from '@arktikum/gantt-core'

import { ITaskComputed, MILESTONE_SIZE } from '@arktikum/gantt-core'
import { memo } from 'react'

import type { ConnectionSide } from '@/hooks/useConnectionDrag.ts'
import type { DragType } from '@/hooks/useDrag.ts'

import { CONNECTOR_ANCHOR_CLASS, ConnectorDot } from '@/components/ConnectorDot/index.ts'
import { MILESTONE_DOT_OFFSET } from '@/connector.ts'
import { useConnectionInteraction } from '@/hooks/useConnectionInteraction.ts'

import styles from './MilestoneMarker.module.css'

export interface MilestoneMarkerProps {
  task: ITaskComputed
  offsetX: number
  offsetY: number
  isSelected: boolean
  warning?: string
  isDragging: boolean
  onClick: (taskId: TaskId, e: React.MouseEvent) => void
  onDoubleClick: (taskId: TaskId) => void
  onDragStart?: (taskId: TaskId, type: DragType, clientX: number) => void
  onConnectionDragStart?: (taskId: TaskId, side: ConnectionSide, clientX: number, clientY: number) => void
  isConnectionTarget?: boolean
  isConnectionDragging?: boolean
  onTargetEnter?: (taskId: TaskId, side: ConnectionSide) => void
  onTargetLeave?: () => void
}

export const MilestoneMarker = memo(function MilestoneMarker({
  task,
  offsetX,
  offsetY,
  isSelected,
  warning,
  isDragging,
  onClick,
  onDoubleClick,
  onDragStart,
  onConnectionDragStart,
  isConnectionTarget,
  isConnectionDragging,
  onTargetEnter,
  onTargetLeave,
}: MilestoneMarkerProps) {
  const classNames = [styles.bar, styles.milestone, CONNECTOR_ANCHOR_CLASS]
  if (task.isRelaxedCritical) classNames.push(styles.critical)
  if (isSelected) classNames.push(styles.selected)
  if (isDragging) classNames.push(styles.dragging)
  if (warning) classNames.push(styles.warning)
  if (isConnectionTarget) classNames.push(styles.connectionTarget)

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return
    onDragStart?.(task.id, 'move', e.clientX)
  }

  const { handleLeftMouseDown, handleTargetEnter, handleTargetLeave } = useConnectionInteraction({
    taskId: task.id,
    isConnectionDragging,
    side: 'start',
    onConnectionDragStart,
    onTargetEnter,
    onTargetLeave,
  })

  const dotStyle = {
    '--connector-dot-offset': `${MILESTONE_DOT_OFFSET}px`,
  } as React.CSSProperties

  return (
    <div
      className={classNames.join(' ')}
      title={warning}
      style={{
        left: task.layout.bar.x - offsetX - MILESTONE_SIZE / 2,
        top: task.layout.bar.y - offsetY + task.layout.bar.height / 2 - MILESTONE_SIZE / 2,
        width: MILESTONE_SIZE,
        height: MILESTONE_SIZE,
      }}
      onMouseDown={handleMouseDown}
      onClick={(e) => onClick(task.id, e)}
      onDoubleClick={(e) => {
        e.stopPropagation()
        onDoubleClick(task.id)
      }}
      onMouseEnter={handleTargetEnter}
      onMouseLeave={handleTargetLeave}
    >
      <ConnectorDot
        side="left"
        withBridge
        style={dotStyle}
        onMouseDown={handleLeftMouseDown}
      />
    </div>
  )
})
