import { FormRow, Input } from '@arktikum/components-react'
import { getDeadlineDay, getLastDay, toDay } from '@arktikum/gantt-core'
import { useId } from 'react'

import { getNewDeadline } from './taskDates.ts'

interface DeadlineRowProps {
  savedDeadline: Date | undefined
  onChange: (deadline: Date | null) => void
}

export function DeadlineRow({ savedDeadline, onChange }: DeadlineRowProps) {
  const id = useId()

  return (
    <FormRow
      label="Deadline"
      htmlFor={id}
    >
      <Input
        id={id}
        type="date"
        min="1000-01-01"
        defaultValue={savedDeadline && toDay(getLastDay(getDeadlineDay(savedDeadline)))}
        onChange={(e) => onChange(getNewDeadline(e.target.value, savedDeadline))}
      />
    </FormRow>
  )
}
