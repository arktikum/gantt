import type { TaskId } from '@arktikum/gantt-core'

import { useCallback, useRef, useState } from 'react'

import type { DraggedDates } from './getDraggedDates.ts'

import { getDraggedDates } from './getDraggedDates.ts'
import { useAutoScheduling } from './useAutoScheduling.ts'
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

function sameDates(a: DraggedDates, b: DraggedDates): boolean {
  return a.startDate.getTime() === b.startDate.getTime() && a.endDate.getTime() === b.endDate.getTime()
}

export function useDrag(onDragEnd?: (taskId: TaskId, startDate: Date, endDate: Date) => void): UseDragResult {
  const controller = useGantt()
  const taskStore = useTaskStore()
  const schedule = useAutoScheduling()
  const [dragState, setDragState] = useState<DragState | null>(null)
  const dragRef = useRef<DragState | null>(null)

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!dragRef.current) return
      const { taskId, startX } = dragRef.current
      const deltaX = e.clientX - startX

      if (!dragRef.current.active) {
        if (Math.abs(deltaX) < 5) return
        dragRef.current.active = true
        setDragState(dragRef.current)
      }

      const current = taskStore.getTaskDates(taskId)
      const dragged = getDraggedDates(controller.getTimeline(), controller.getCalendar(), dragRef.current, deltaX)
      if (current && !sameDates(current, dragged)) {
        controller.updateTask(taskId, dragged)
      }
    },
    [controller, taskStore]
  )

  const handleMouseUp = useCallback(() => {
    const drag = dragRef.current
    dragRef.current = null
    setDragState(null)
    document.removeEventListener('mousemove', handleMouseMove)
    document.removeEventListener('mouseup', handleMouseUp)
    if (!drag?.active) return

    const { taskId, initialStartDate, initialEndDate } = drag
    suppressNextClick()
    try {
      schedule(taskId)
    } finally {
      const computed = taskStore.getTaskDates(taskId)
      if (computed && !sameDates(computed, { startDate: initialStartDate, endDate: initialEndDate })) {
        onDragEnd?.(taskId, computed.startDate, computed.endDate)
      }
    }
  }, [taskStore, schedule, handleMouseMove, onDragEnd])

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
