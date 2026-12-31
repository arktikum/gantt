import type { DependencyType, TaskId } from '@arktikum/gantt-core'

import { useCallback, useRef, useState } from 'react'

import { useAutoScheduling } from './useAutoScheduling.ts'
import { useGantt } from './useGantt.ts'

export type ConnectionSide = 'start' | 'end'

export interface ConnectionDragState {
  sourceTaskId: TaskId
  sourceSide: ConnectionSide
  cursorX: number
  cursorY: number
  targetTaskId: TaskId | null
  targetSide: ConnectionSide | null
}

export interface UseConnectionDragResult {
  isConnectionDragging: boolean
  connectionDragState: ConnectionDragState | null
  startConnectionDrag: (taskId: TaskId, side: ConnectionSide, clientX: number, clientY: number) => void
  setConnectionTarget: (taskId: TaskId | null, side: ConnectionSide | null) => void
}

export function resolveDependencyType(sourceSide: ConnectionSide, targetSide: ConnectionSide | null): DependencyType {
  const effectiveTarget = targetSide ?? (sourceSide === 'end' ? 'start' : 'start')
  if (sourceSide === 'end' && effectiveTarget === 'start') return 'FS'
  if (sourceSide === 'start' && effectiveTarget === 'start') return 'SS'
  if (sourceSide === 'end' && effectiveTarget === 'end') return 'FF'
  return 'SF'
}

export function useConnectionDrag(
  onConnectionCreated?: (predecessorId: TaskId, successorId: TaskId, type: DependencyType) => void,
): UseConnectionDragResult {
  const controller = useGantt()
  const schedule = useAutoScheduling()
  const [dragState, setDragState] = useState<ConnectionDragState | null>(null)
  const dragRef = useRef<ConnectionDragState | null>(null)

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!dragRef.current) return
    const updated: ConnectionDragState = {
      ...dragRef.current,
      cursorX: e.clientX,
      cursorY: e.clientY,
    }
    dragRef.current = updated
    setDragState(updated)
  }, [])

  const handleMouseUp = useCallback(() => {
    const state = dragRef.current
    if (state?.targetTaskId && state.targetTaskId !== state.sourceTaskId) {
      const type = resolveDependencyType(state.sourceSide, state.targetSide)
      try {
        const { sourceTaskId: predecessorId, targetTaskId: successorId } = state
        controller.batch(() => {
          controller.addDependency({ predecessorId, successorId, type })
          schedule(successorId)
        })
        onConnectionCreated?.(state.sourceTaskId, state.targetTaskId, type)
      } catch {
        // Cycle, duplicate or nested tasks — silently cancel
      }
    }

    dragRef.current = null
    setDragState(null)
    document.removeEventListener('mousemove', handleMouseMove)
    document.removeEventListener('mouseup', handleMouseUp)
  }, [controller, schedule, handleMouseMove, onConnectionCreated])

  const startConnectionDrag = useCallback(
    (taskId: TaskId, side: ConnectionSide, clientX: number, clientY: number) => {
      const state: ConnectionDragState = {
        sourceTaskId: taskId,
        sourceSide: side,
        cursorX: clientX,
        cursorY: clientY,
        targetTaskId: null,
        targetSide: null,
      }
      dragRef.current = state
      setDragState(state)
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
    },
    [handleMouseMove, handleMouseUp],
  )

  const setConnectionTarget = useCallback(
    (taskId: TaskId | null, side: ConnectionSide | null) => {
      if (!dragRef.current) return
      if (taskId !== null && !controller.canConnect(dragRef.current.sourceTaskId, taskId)) return
      const updated: ConnectionDragState = {
        ...dragRef.current,
        targetTaskId: taskId,
        targetSide: side,
      }
      dragRef.current = updated
      setDragState(updated)
    },
    [controller],
  )

  return {
    isConnectionDragging: dragState !== null,
    connectionDragState: dragState,
    startConnectionDrag,
    setConnectionTarget,
  }
}
