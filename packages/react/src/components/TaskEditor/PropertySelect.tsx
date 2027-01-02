import type { SelectProps } from '@arktikum/components-react'

import { Select } from '@arktikum/components-react'

interface PropertySelectProps extends SelectProps {
  options: readonly string[]
  savedValue: string
}

export function PropertySelect({ options, savedValue, ...props }: PropertySelectProps) {
  // The user may have renamed or deleted the option of this task
  const values = savedValue === '' || options.includes(savedValue) ? options : [savedValue, ...options]

  return (
    <Select
      width="fullWidth"
      defaultValue={savedValue}
      {...props}
    >
      <option value="">No value</option>
      {values.map((value) => (
        <option
          key={value}
          value={value}
        >
          {value}
        </option>
      ))}
    </Select>
  )
}
