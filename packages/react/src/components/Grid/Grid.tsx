import type { ITimelineColumn, IVisibleRow } from '@arktikum/evergantt-core'
import type { ReactNode } from 'react'

import { Fragment } from 'react'

import { useLayout, useViewport } from '@/hooks/index.ts'

import styles from './Grid.module.css'

export interface GridColumnProps {
  column: ITimelineColumn
  left: number
  width: number
}

export interface GridRowProps {
  row: IVisibleRow
  top: number
  height: number
}

export interface GridProps {
  className?: string
  renderColumn?: (props: GridColumnProps) => ReactNode
  renderRow?: (props: GridRowProps) => ReactNode
}

export function Grid({ className, renderColumn, renderRow }: GridProps) {
  const layout = useLayout()
  const { viewport } = useViewport()

  return (
    <div className={`${styles.grid} ${className ?? ''}`}>
      {layout.visibleColumns.map((column) => {
        const classNames = [styles.column]
        if (column.isWeekend) classNames.push(styles.weekend)
        if (column.isToday) classNames.push(styles.today)

        const left = column.x - viewport.x * layout.scaleX
        const width = column.width

        const content = renderColumn ? (
          renderColumn({ column, left, width })
        ) : (
          <div
            className={classNames.join(' ')}
            style={{ left, width }}
          />
        )

        return <Fragment key={`col-${column.date.toISOString()}`}>{content}</Fragment>
      })}

      {layout.visibleRows.map((row) => {
        const top = row.y - viewport.y * layout.scaleY
        const height = row.height

        const content = renderRow ? (
          renderRow({ row, top, height })
        ) : (
          <div
            className={styles.row}
            style={{ top, height }}
          />
        )

        return <Fragment key={`row-${row.taskId}`}>{content}</Fragment>
      })}
    </div>
  )
}
