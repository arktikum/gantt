import type { ITaskProperty, TaskPropertyValue } from '@arktikum/gantt-core'

import { FormRow, Input } from '@arktikum/components-react'
import { useId } from 'react'

interface TaskPropertyRowProps {
  property: ITaskProperty
  savedValue: TaskPropertyValue | undefined
  onChange: (text: string) => void
}

export function TaskPropertyRow({ property, savedValue, onChange }: TaskPropertyRowProps) {
  const id = useId()

  return (
    <FormRow
      label={property.name}
      htmlFor={id}
    >
      <Input
        id={id}
        type={property.type}
        step="any"
        // Controlled number inputs lose the dot while the user is typing 1.5
        defaultValue={savedValue}
        onChange={(e) => onChange(e.target.value)}
      />
      {property.type === 'number' && property.currency}
    </FormRow>
  )
}
