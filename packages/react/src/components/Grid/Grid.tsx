import type { CSSProperties } from 'react'

import { useMemo } from 'react'

import { useContentOffset, useGantt, useLayout, useViewport } from '@/hooks/index.ts'

import styles from './Grid.module.css'

interface TintedColumn {
  index: number
  isWeekend: boolean
  isToday: boolean
}

export interface GridProps {
  className?: string
}

export function Grid({ className }: GridProps) {
  const layout = useLayout()
  const { viewport } = useViewport()
  const { offsetX, offsetY } = useContentOffset()
  const controller = useGantt()

  const timeline = controller.getTimeline()
  const config = controller.getTimelineConfig()
  const cellW = config.pixelsPerUnit
  const cellH = controller.getRowHeight()

  // Vertical modulo keeps the value bounded — scroll positions can reach
  // 15_000_000px, which degrades background-position precision.
  const patternOffsetY = cellH > 0 ? -(offsetY % cellH) : 0

  // Lines start on a column boundary, so they need no horizontal pattern offset. Lines and tints extend
  // a viewport beyond the visible columns to stay ahead of native scrolling until the next render.
  const paddingColumns = cellW > 0 ? Math.ceil(viewport.width / cellW) : 0
  const firstColumn = Math.max(0, layout.startIndexInclusiveX - paddingColumns)
  const lastColumn = layout.startIndexInclusiveX + layout.visibleColumns.length + paddingColumns

  const tintedColumns = useMemo(() => {
    const result: TintedColumn[] = []
    const columnCount = config.pixelsPerUnit > 0 ? Math.floor(timeline.getTotalWidth() / config.pixelsPerUnit) + 1 : 0
    const today = new Date().toDateString()

    for (let index = firstColumn; index < Math.min(lastColumn, columnCount); index++) {
      const date = timeline.addUnit(config.startDate, config.unit, index)
      const isWeekend = timeline.isWeekend(date)
      const isToday = date.toDateString() === today
      if (isWeekend || isToday) result.push({ index, isWeekend, isToday })
    }
    return result
  }, [timeline, config, firstColumn, lastColumn])

  const linesStyle = {
    '--grid-cell-w': `${cellW}px`,
    '--grid-cell-h': `${cellH}px`,
    '--grid-offset-y': `${patternOffsetY}px`,
    left: firstColumn * cellW - offsetX,
    width: (lastColumn - firstColumn) * cellW,
  } as CSSProperties

  return (
    <div className={`${styles.grid} ${className ?? ''}`}>
      {/* Weekend/today tints are calendar-based and can't be expressed in a
          repeating gradient, so render them as a thin overlay. */}
      {tintedColumns.map(({ index, isWeekend, isToday }) => {
        const classNames = [styles.shade]
        if (isWeekend) classNames.push(styles.weekend)
        if (isToday) classNames.push(styles.today)

        return (
          <div
            key={index}
            className={classNames.join(' ')}
            style={{ left: index * cellW - offsetX, width: cellW }}
          />
        )
      })}

      {/* Gridlines painted once with CSS, above the tints. */}
      <div className={styles.lines} style={linesStyle} />
    </div>
  )
}
