import { Input } from '@arktikum/components-react'
import { useRef } from 'react'

import styles from './TaskListRowColumn.module.css'

interface ColumnInputProps {
  type: 'date' | 'number'
  label: string
  value: string
  step?: 'any'
  onCommit: (value: string) => void
  onEditEnd: () => void
}

/** Saves the value when it loses the focus, except after Escape */
export function ColumnInput({ type, label, value, step, onCommit, onEditEnd }: ColumnInputProps) {
  const isCancelledRef = useRef(false)

  return (
    <Input
      className={styles[type]}
      type={type}
      aria-label={label}
      autoFocus
      defaultValue={value}
      step={step}
      min={type === 'date' ? '1000-01-01' : undefined}
      onFocus={(e) => e.target.select()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') isCancelledRef.current = true
      }}
      onBlur={({ target }) => {
        const isChanged = target.value !== '' && target.value !== value
        if (isChanged && target.validity.valid && !isCancelledRef.current) onCommit(target.value)
        onEditEnd()
      }}
    />
  )
}
