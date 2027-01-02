import type { ITaskProperty, TaskPropertyValue } from '@arktikum/gantt-core'

import { FormRow, Input } from '@arktikum/components-react'
import { useId } from 'react'

import { PropertySelect } from './PropertySelect.tsx'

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
      {property.type === 'enum' ? (
        <PropertySelect
          id={id}
          options={property.options}
          savedValue={String(savedValue ?? '')}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input
          id={id}
          type={property.type}
          step="any"
          // Controlled number inputs lose the dot while the user is typing 1.5
          defaultValue={savedValue}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {property.type === 'number' && property.currency}
    </FormRow>
  )
}
