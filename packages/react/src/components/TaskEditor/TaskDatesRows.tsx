import type { Task } from '@arktikum/gantt-core'

import { DateInput, DateRangeRows, FormRow } from '@arktikum/components-react'

import type { TaskDraft } from './taskDraft.ts'

import { isMidnight, takesWholeDays, toLocalDate, toUtcDate } from './taskDates.ts'

interface TaskDatesRowsProps {
  task: Task
  draft: TaskDraft
  onChange: (changes: TaskDraft) => void
}

export function TaskDatesRows({ task, draft, onChange }: TaskDatesRowsProps) {
  switch (task.type) {
    case 'task': {
      const dates = { startDate: draft.startDate ?? task.startDate, endDate: draft.endDate ?? task.endDate }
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
    }
    case 'milestone':
      return (
        <FormRow label="Date">
          <DateInput
            label="Milestone"
            value={toLocalDate(draft.startDate ?? task.date)}
            withTime={!isMidnight(task.date)}
            onChange={(date) => onChange({ startDate: toUtcDate(date) })}
          />
        </FormRow>
      )
    case 'summary':
      // Its dates depend on the subtasks
      return null
  }
}
