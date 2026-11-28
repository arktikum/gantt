import type { ReactNode } from 'react'

import { useGanttContext } from '@/context/index.ts'

import styles from './GanttChart.module.css'

export interface GanttChartProps {
  children?: ReactNode
  className?: string
}

export function GanttChart({ children, className }: GanttChartProps) {
  const { containerRef } = useGanttContext()
  return (
    <div
      ref={containerRef}
      className={`${styles.chart} ${className ?? ''}`}
    >
      {children}
    </div>
  )
}
