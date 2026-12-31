import type { TaskType } from '@arktikum/gantt-core'

import { DateInput, DateRangeRows, FormRow } from '@arktikum/components-react'
import { useState } from 'react'

import { isMidnight, moveDates, takesWholeDays, type TaskDates, toLocalDate, toUtcDate } from './taskDates.ts'

interface DatesRowsProps {
  dates: TaskDates
  onChange: (dates: TaskDates) => void
}

interface TaskDatesRowsProps extends DatesRowsProps {
  type: TaskType
}

export function TaskDatesRows({ type, dates, onChange }: TaskDatesRowsProps) {
  switch (type) {
    case 'task':
      return (
        <DateRangeRows
          value={{
            startDate: toLocalDate(dates.startDate),
            endDate: toLocalDate(dates.endDate),
            allDay: takesWholeDays(dates),
          }}
          onChange={({ startDate, endDate }) =>
            onChange({ startDate: toUtcDate(startDate), endDate: toUtcDate(endDate) })
          }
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
  // Stays the same during editing, otherwise the time input disappears when the user enters 00:00
  const [withTime] = useState(() => !isMidnight(dates.startDate))

  return (
    <FormRow label="Date">
      <DateInput
        label="Milestone"
        value={toLocalDate(dates.startDate)}
        withTime={withTime}
        onChange={(date) => onChange(moveDates(dates, toUtcDate(date)))}
      />
    </FormRow>
  )
}
