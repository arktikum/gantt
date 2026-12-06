import type { CSSProperties } from 'react'

import { useGantt, useLayout, useViewport } from '@/hooks/index.ts'

import styles from './Grid.module.css'

export interface GridProps {
  className?: string
}

export function Grid({ className }: GridProps) {
  const layout = useLayout()
  const { viewport } = useViewport()
  const controller = useGantt()

  const cellW = controller.getTimelineConfig().pixelsPerUnit
  const cellH = controller.getRowHeight()

  // background-position shifts the repeating pattern opposite to the scroll
  // offset. Modulo keeps the value bounded — scroll positions can reach
  // 15_000_000px, which degrades background-position precision.
  const offsetX = cellW > 0 ? -((viewport.x * layout.scaleX) % cellW) : 0
  const offsetY = cellH > 0 ? -((viewport.y * layout.scaleY) % cellH) : 0

  const style = {
    '--grid-cell-w': `${cellW}px`,
    '--grid-cell-h': `${cellH}px`,
    '--grid-offset-x': `${offsetX}px`,
    '--grid-offset-y': `${offsetY}px`,
  } as CSSProperties

  return (
    <div className={`${styles.grid} ${className ?? ''}`} style={style}>
      {/* Weekend/today tints are calendar-based and can't be expressed in a
          repeating gradient, so render them as a thin overlay. */}
      {layout.visibleColumns.map((column) => {
        if (!column.isWeekend && !column.isToday) return null

        const classNames = [styles.shade]
        if (column.isWeekend) classNames.push(styles.weekend)
        if (column.isToday) classNames.push(styles.today)

        const left = column.x - viewport.x * layout.scaleX
        const width = column.width

        return (
          <div
            key={`shade-${column.date.toISOString()}`}
            className={classNames.join(' ')}
            style={{ left, width }}
          />
        )
      })}

      {/* Gridlines painted once with CSS, above the tints. */}
      <div className={styles.lines} />
    </div>
  )
}
