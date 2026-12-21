import type { ReactNode } from 'react'

import styles from './GanttContainer.module.css'

export interface GanttContainerProps {
  children?: ReactNode
  className?: string
  gap?: number
}

export function GanttContainer({ children, gap, className }: GanttContainerProps) {
  return <div className={`${styles.container} ${className ?? ''}`} style={{
    gap: gap ?? 0,
  }}>{children}</div>
}
