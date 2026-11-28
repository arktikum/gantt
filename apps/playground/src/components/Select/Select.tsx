import type { SelectHTMLAttributes } from 'react'

import styles from './Select.module.css'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {}

export function Select({ className, children, ...props }: SelectProps) {
  return (
    <span className={styles.wrap}>
      <select
        className={`${styles.select} ${className ?? ''}`}
        {...props}
      >
        {children}
      </select>
    </span>
  )
}
