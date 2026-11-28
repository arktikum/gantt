import type { ReactNode } from 'react'

import styles from './GanttContainer.module.css'

export interface GanttContainerProps {
  children?: ReactNode
  className?: string
}

export function GanttContainer({ children, className }: GanttContainerProps) {
  return <div className={`${styles.container} ${className ?? ''}`}>{children}</div>
}
