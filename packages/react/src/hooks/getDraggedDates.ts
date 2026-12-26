import type { TimelineCalculator } from '@arktikum/gantt-core'

import type { DragState } from './useDrag.ts'

export interface DraggedDates {
  startDate: Date
  endDate: Date
}

export function getDraggedDates(timeline: TimelineCalculator, drag: DragState, deltaX: number): DraggedDates {
  const { type, initialStartDate, initialEndDate } = drag
  if (deltaX === 0) {
    return { startDate: initialStartDate, endDate: initialEndDate }
  }

  const startPx = timeline.dateToPixel(initialStartDate)
  const endPx = timeline.dateToPixel(initialEndDate)

  switch (type) {
    case 'move': {
      const startDate = timeline.snapDate(timeline.pixelToDate(startPx + deltaX))
      const duration = initialEndDate.getTime() - initialStartDate.getTime()
      return { startDate, endDate: new Date(startDate.getTime() + duration) }
    }
    // When the nearest snap point would leave the task empty, a resize takes the one on the other side of the pointer
    case 'resize-start': {
      const date = timeline.pixelToDate(Math.min(startPx + deltaX, endPx - 1))
      const snapped = timeline.snapDate(date)
      return {
        startDate: snapped < initialEndDate ? snapped : timeline.snapDate(date, Math.floor),
        endDate: initialEndDate,
      }
    }
    case 'resize-end': {
      const date = timeline.pixelToDate(Math.max(endPx + deltaX, startPx + 1))
      const snapped = timeline.snapDate(date)
      return {
        startDate: initialStartDate,
        endDate: snapped > initialStartDate ? snapped : timeline.snapDate(date, Math.ceil),
      }
    }
  }
}
