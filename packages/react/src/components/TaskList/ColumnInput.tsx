import { Input } from '@arktikum/components-react'
import { useRef, useState } from 'react'

import type { CellInput } from './cells.ts'

import styles from './TaskListRowColumn.module.css'

interface ColumnInputProps extends CellInput {
  label: string
  /** Takes the whole column */
  isWide?: boolean
  /** Keeps the input open on Enter and Tab while there is an error */
  getError?: (value: string) => string | undefined
  onCommit: (value: string) => void
  onEditEnd: () => void
}

/** While the user types a year, it's very small at first */
const MIN_VALUES: Partial<Record<ColumnInputProps['type'], string>> = {
  date: '1000-01-01',
  'datetime-local': '1000-01-01T00:00',
}

/** Saves the value when it loses the focus, except after Escape */
export function ColumnInput({
  type,
  label,
  value,
  step,
  isOptional = false,
  isWide = false,
  getError,
  onCommit,
  onEditEnd,
}: ColumnInputProps) {
  const isCancelledRef = useRef(false)
  const [hasError, setHasError] = useState(false)

  return (
    <Input
      className={`${styles[type]} ${isWide ? styles.wide : ''}`}
      type={type}
      aria-label={label}
      aria-invalid={hasError || undefined}
      autoFocus
      defaultValue={value}
      step={step}
      min={MIN_VALUES[type]}
      onFocus={(e) => e.target.select()}
      onChange={({ target }) => {
        target.setCustomValidity(getError?.(target.value) ?? '')
        setHasError(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') isCancelledRef.current = true
        // The browser shows the error next to the input
        if (getError && (e.key === 'Enter' || e.key === 'Tab') && !e.currentTarget.reportValidity()) {
          e.preventDefault()
          e.stopPropagation()
          setHasError(true)
        }
      }}
      onBlur={({ target }) => {
        onEditEnd()
        const isIgnored = target.value === '' && !isOptional
        const isChanged = !isIgnored && target.value !== value
        if (isChanged && target.validity.valid && !isCancelledRef.current) onCommit(target.value)
      }}
    />
  )
}
