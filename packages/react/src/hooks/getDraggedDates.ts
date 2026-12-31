import type { TimelineCalculator, WorkingCalendar } from '@arktikum/gantt-core'

import type { DragState } from './useDrag.ts'

export interface DraggedDates {
  startDate: Date
  endDate: Date
}

export function getDraggedDates(
  timeline: TimelineCalculator,
  calendar: WorkingCalendar,
  drag: DragState,
  deltaX: number
): DraggedDates {
  const { type, initialStartDate, initialEndDate } = drag
  if (deltaX === 0) {
    return { startDate: initialStartDate, endDate: initialEndDate }
  }

  const startPx = timeline.dateToPixel(initialStartDate)
  const endPx = timeline.dateToPixel(initialEndDate)

  switch (type) {
    case 'move': {
      const startDate = timeline.snapDate(timeline.pixelToDate(startPx + deltaX))
      const initialDates = { startDate: initialStartDate, endDate: initialEndDate }
      if (startDate.getTime() === initialStartDate.getTime()) return initialDates

      return calendar.moveTo(initialDates, calendar.skipDaysOff(startDate, deltaX > 0 ? 'next' : 'previous'))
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
