import type { TaskType } from '@arktikum/gantt-core'

import { DateInput, DateRangeRows, FormRow } from '@arktikum/components-react'
import { useState } from 'react'

import { useGantt } from '@/hooks/index.ts'

import { isMidnight, takesWholeDays, type TaskDates, toLocalDate, toUtcDate } from './taskDates.ts'

interface DatesRowsProps {
  dates: TaskDates
  onChange: (dates: TaskDates) => void
}

interface TaskDatesRowsProps extends DatesRowsProps {
  type: TaskType
}

export function TaskDatesRows({ type, dates, onChange }: TaskDatesRowsProps) {
  const calendar = useGantt().getCalendar()
  const allDay = takesWholeDays(dates)
  const startDate = toLocalDate(dates.startDate)

  switch (type) {
    case 'task':
      return (
        <DateRangeRows
          value={{
            startDate,
            endDate: toLocalDate(dates.endDate),
            allDay,
          }}
          onChange={(range) => {
            const newDates = { startDate: toUtcDate(range.startDate), endDate: toUtcDate(range.endDate) }
            const isMoved = range.allDay === allDay && range.startDate.getTime() !== startDate.getTime()
            onChange(isMoved ? calendar.moveTo(dates, newDates.startDate) : newDates)
          }}
        />
      )
    case 'milestone':
      return (
        <MilestoneDateRow
          dates={dates}
          onChange={onChange}
        />
      )
    case 'summary':
      // Its dates depend on the subtasks
      return null
  }
}

function MilestoneDateRow({ dates, onChange }: DatesRowsProps) {
  const calendar = useGantt().getCalendar()
  // Stays the same during editing, otherwise the time input disappears when the user enters 00:00
  const [withTime] = useState(() => !isMidnight(dates.startDate))

  return (
    <FormRow label="Date">
      <DateInput
        label="Milestone"
        value={toLocalDate(dates.startDate)}
        withTime={withTime}
        onChange={(date) => onChange(calendar.moveTo(dates, toUtcDate(date)))}
      />
    </FormRow>
  )
}
