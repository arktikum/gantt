import type { CSSProperties } from 'react'

import { isToday } from '@arktikum/gantt-core'
import { useMemo } from 'react'

import { useContentOffset, useGantt, useLayout, useViewport } from '@/hooks/index.ts'

import styles from './Grid.module.css'

interface TintedColumn {
  index: number
  isWeekend: boolean
  isHoliday: boolean
  isToday: boolean
}

export interface GridProps {
  className?: string
}

/**
 * Extends the range by at least `padding` cells, snapped to multiples of `padding`. Moving the grid repaints
 * everything drawn over it, so it should happen once per viewport rather than on every crossed cell.
 */
function padRange(start: number, count: number, padding: number): [first: number, last: number] {
  const from = Math.max(0, start)
  if (padding <= 0) return [from, from + count]

  return [
    Math.max(0, Math.floor(from / padding) - 1) * padding,
    (Math.ceil((from + count) / padding) + 1) * padding,
  ]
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

  // Lines start on a cell boundary, so they need no pattern offset. Lines and tints extend at least
  // a viewport beyond the visible cells to stay ahead of native scrolling until the next render.
  const paddingColumns = cellW > 0 ? Math.ceil(viewport.width / cellW) : 0
  const [firstColumn, lastColumn] = padRange(layout.startIndexInclusiveX, layout.visibleColumns.length, paddingColumns)

  const paddingRows = cellH > 0 ? Math.ceil(viewport.height / cellH) : 0
  const [firstRow, lastRow] = padRange(layout.startIndexInclusiveY, layout.visibleRows.length, paddingRows)

  const tintedColumns = useMemo(() => {
    const result: TintedColumn[] = []
    const totalWidth = Math.max(timeline.getTotalWidth(), viewport.width)
    const columnCount = config.pixelsPerUnit > 0 ? Math.floor(totalWidth / config.pixelsPerUnit) + 1 : 0

    for (let index = firstColumn; index < Math.min(lastColumn, columnCount); index++) {
      const date = timeline.getColumnDate(index)
      const column = {
        index,
        isWeekend: timeline.isWeekendColumn(date),
        isHoliday: timeline.isHolidayColumn(date),
        isToday: isToday(date),
      }
      if (column.isWeekend || column.isHoliday || column.isToday) result.push(column)
    }
    return result
  }, [timeline, config, viewport.width, firstColumn, lastColumn])

  const linesStyle = {
    '--grid-cell-w': `${cellW}px`,
    '--grid-cell-h': `${cellH}px`,
    left: firstColumn * cellW - offsetX,
    width: (lastColumn - firstColumn) * cellW,
    top: firstRow * cellH - offsetY,
    height: (lastRow - firstRow) * cellH,
  } as CSSProperties

  return (
    <div className={`${styles.grid} ${className ?? ''}`}>
      {/* Weekend/holiday/today tints are calendar-based and can't be expressed in a
          repeating gradient, so render them as a thin overlay. */}
      {tintedColumns.map(({ index, isWeekend, isHoliday, isToday }) => {
        const classNames = [styles.shade]
        if (isWeekend) classNames.push(styles.weekend)
        if (isToday) classNames.push(styles.today)
        if (isHoliday) classNames.push(styles.holiday)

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
