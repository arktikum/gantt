import type { TaskId } from '@arktikum/evergantt-core'

import { useCallback } from 'react'

import type { ConnectionSide } from './useConnectionDrag.ts'

export interface UseConnectionInteractionOptions {
  taskId: TaskId
  isConnectionDragging?: boolean
  side?: ConnectionSide
  onConnectionDragStart?: (taskId: TaskId, side: ConnectionSide, clientX: number, clientY: number) => void
  onTargetEnter?: (taskId: TaskId, side: ConnectionSide) => void
  onTargetLeave?: () => void
}

export interface UseConnectionInteractionResult {
  handleLeftMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void
  handleRightMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void
  handleTargetEnter: (e: React.MouseEvent<HTMLDivElement>) => void
  handleTargetLeave: () => void
}

export function useConnectionInteraction({
  taskId,
  isConnectionDragging,
  side,
  onConnectionDragStart,
  onTargetEnter,
  onTargetLeave,
}: UseConnectionInteractionOptions): UseConnectionInteractionResult {
  const startDrag = useCallback(
    (connectionSide: ConnectionSide, e: React.MouseEvent<HTMLDivElement>) => {
      e.stopPropagation()
      e.preventDefault()
      onConnectionDragStart?.(taskId, connectionSide, e.clientX, e.clientY)
    },
    [taskId, onConnectionDragStart]
  )

  const handleLeftMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => startDrag('start', e),
    [startDrag]
  )

  const handleRightMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => startDrag('end', e),
    [startDrag]
  )

  const handleTargetEnter = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isConnectionDragging) return
      if (side) {
        onTargetEnter?.(taskId, side)
        return
      }
      const rect = e.currentTarget.getBoundingClientRect()
      const hoveredSide: ConnectionSide = e.clientX < rect.left + rect.width / 2 ? 'start' : 'end'
      onTargetEnter?.(taskId, hoveredSide)
    },
    [taskId, isConnectionDragging, side, onTargetEnter]
  )

  const handleTargetLeave = useCallback(() => {
    if (!isConnectionDragging) return
    onTargetLeave?.()
  }, [isConnectionDragging, onTargetLeave])

  return { handleLeftMouseDown, handleRightMouseDown, handleTargetEnter, handleTargetLeave }
}
