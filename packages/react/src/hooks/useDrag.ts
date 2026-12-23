import type { TaskId } from '@arktikum/gantt-core'

import { useCallback, useRef, useState } from 'react'

import { useGantt, useTaskStore } from './useGantt.ts'

export type DragType = 'move' | 'resize-start' | 'resize-end'

export interface DragState {
  taskId: TaskId
  type: DragType
  startX: number
  initialStartDate: Date
  initialEndDate: Date
  active: boolean
}

export interface UseDragResult {
  isDragging: boolean
  dragState: DragState | null
  startDrag: (taskId: TaskId, type: DragType, clientX: number) => void
}

/** The browser fires a click right after the mouseup that ends a drag; it must not count as a click on the task. */
function suppressNextClick(): void {
  const handleClick = (e: MouseEvent) => e.stopPropagation()

  window.addEventListener('click', handleClick, { capture: true, once: true })
  setTimeout(() => window.removeEventListener('click', handleClick, { capture: true }))
}

export function useDrag(onDragEnd?: (taskId: TaskId, startDate: Date, endDate: Date) => void): UseDragResult {
  const controller = useGantt()
  const taskStore = useTaskStore()
  const [dragState, setDragState] = useState<DragState | null>(null)
  const dragRef = useRef<DragState | null>(null)

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!dragRef.current) return
      const { taskId, type, startX, initialStartDate, initialEndDate } = dragRef.current
      const deltaX = e.clientX - startX

      if (!dragRef.current.active) {
        if (Math.abs(deltaX) < 5) return
        dragRef.current.active = true
        setDragState(dragRef.current)
      }

      const timeline = controller.getTimeline()
      const initialStartPx = timeline.dateToPixel(initialStartDate)
      const initialEndPx = timeline.dateToPixel(initialEndDate)

      let newStartDate: Date
      let newEndDate: Date

      if (type === 'move') {
        newStartDate = timeline.pixelToDate(initialStartPx + deltaX)
        newEndDate = timeline.pixelToDate(initialEndPx + deltaX)
      } else if (type === 'resize-start') {
        newStartDate = timeline.pixelToDate(Math.min(initialStartPx + deltaX, initialEndPx - 1))
        newEndDate = initialEndDate
      } else {
        newStartDate = initialStartDate
        newEndDate = timeline.pixelToDate(Math.max(initialEndPx + deltaX, initialStartPx + 1))
      }

      controller.updateTask(taskId, { startDate: newStartDate, endDate: newEndDate })
    },
    [controller]
  )

  const handleMouseUp = useCallback(() => {
    if (dragRef.current?.active) {
      suppressNextClick()
      controller.extendTimelineToTask(dragRef.current.taskId)

      const computed = taskStore.getTaskDates(dragRef.current.taskId)
      if (computed) {
        onDragEnd?.(dragRef.current.taskId, computed.startDate, computed.endDate)
      }
    }
    dragRef.current = null
    setDragState(null)
    document.removeEventListener('mousemove', handleMouseMove)
    document.removeEventListener('mouseup', handleMouseUp)
  }, [controller, taskStore, handleMouseMove, onDragEnd])

  const startDrag = useCallback(
    (taskId: TaskId, type: DragType, clientX: number) => {
      const computed = taskStore.getTaskDates(taskId)
      if (!computed) return

      const task = taskStore.get(taskId)
      if (!task || task.type === 'summary') return

      dragRef.current = {
        taskId,
        type,
        startX: clientX,
        initialStartDate: computed.startDate,
        initialEndDate: computed.endDate,
        active: false,
      }

      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
    },
    [taskStore, handleMouseMove, handleMouseUp]
  )

  return {
    isDragging: dragState !== null,
    dragState,
    startDrag,
  }
}
