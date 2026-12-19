import type { ITimelineColumn, TimeScaleUnit } from '@arktikum/gantt-core'
import type { ReactNode } from 'react'

import { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react'

import { ExpandIcon } from '@/components/icons/index.ts'
import Separator from '@/components/Separator/Separator.tsx'
import { useTaskListCollapseContext } from '@/context/index.ts'
import { useGantt, useLayout, useViewport } from '@/hooks/index.ts'

import styles from './TimelineHeader.module.css'
import { LRU } from '@arktikum/gantt-core'

export interface TimelineHeaderCellProps {
  column: ITimelineColumn
}

export interface TimelineHeaderGroupProps {
  label: string
  width: number
}

export interface TimelineHeaderProps {
  className?: string
  renderCell?: (props: TimelineHeaderCellProps) => ReactNode
  renderGroupCell?: (props: TimelineHeaderGroupProps) => ReactNode
  expandIcon?: ReactNode
}

interface HeaderGroup {
  key: string
  label: string
  width: number
  startX: number
  endX: number
}

const LABEL_CACHE = new LRU<string, string>(15)

function getGroup(date: Date, unit: TimeScaleUnit): { key: string; label: string } {
  switch (unit) {
    case 'hour': {
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
      return {
        key: key,
        label: LABEL_CACHE.getOrPutIfAbsent(key, () =>
          date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
        ),
      }
    }
    case 'day':
    case 'week': {
      const key = `${date.getFullYear()}-${date.getMonth()}`
      return {
        key: key,
        label: LABEL_CACHE.getOrPutIfAbsent(key, () =>
          date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
        ),
      }
    }
    case 'month':
    case 'quarter':
      return {
        key: `${date.getFullYear()}`,
        label: date.getFullYear().toString(),
      }
    case 'year':
      return { key: 'single', label: '' }
  }
}

export function TimelineHeader({ className, renderCell, renderGroupCell, expandIcon }: TimelineHeaderProps) {
  const controller = useGantt()
  const layout = useLayout()
  const { viewport } = useViewport()
  const taskListCollapse = useTaskListCollapseContext()
  const expandCornerRef = useRef<HTMLDivElement>(null)

  const showExpandButton = taskListCollapse?.collapsible === true && taskListCollapse.collapsed
  const [leftCornerWidth, setLeftCornerWidth] = useState(0)

  useLayoutEffect(() => {
    const el = expandCornerRef.current
    setLeftCornerWidth(el ? el.clientWidth : 0)
  }, [showExpandButton])

  const unit = controller.getTimelineConfig().unit
  const isSingleLevel = unit === 'year'

  const groups = useMemo<HeaderGroup[]>(() => {
    if (isSingleLevel) return []

    const result: HeaderGroup[] = []
    for (const column of layout.visibleColumns) {
      const group = getGroup(column.date, unit)
      const last = result[result.length - 1]
      if (last && last.key === group.key) {
        last.width += column.width
        last.endX = column.x + column.width
      } else {
        result.push({
          key: group.key,
          label: group.label,
          width: column.width,
          startX: column.x,
          endX: column.x + column.width,
        })
      }
    }
    return result
  }, [layout.visibleColumns, unit, isSingleLevel])

  const translateX = `translateX(${-viewport.x * layout.scaleX + layout.offsetX}px)`

  const viewportLeftX = viewport.x * layout.scaleX + leftCornerWidth
  const activeGroup = groups.find((group) => group.startX < viewportLeftX && viewportLeftX <= group.endX)
  const stickyWidth = activeGroup ? Math.max(0, Math.min(activeGroup.endX - viewportLeftX, viewport.width)) : 0

  const groupsContent = (
    <>
      {groups.map((group) => {
        const gap = group == activeGroup ? leftCornerWidth : 0
        const content = renderGroupCell ? (
          renderGroupCell({ label: group.label, width: group.width })
        ) : (
          <div
            className={styles.groupCell}
            style={{ width: group.width - gap }}
          >
            {group.label}
          </div>
        )
        return <Fragment key={group.key}>{content}</Fragment>
      })}
    </>
  )

  const columnsContent = (
    <>
      {layout.visibleColumns.map((column) => {
        const classNames = [styles.column]
        if (column.isWeekend) classNames.push(styles.weekend)
        if (column.isToday) classNames.push(styles.today)
        if (column.isHoliday) classNames.push(styles.holiday)

        const content = renderCell ? (
          renderCell({ column })
        ) : (
          <div
            className={classNames.join(' ')}
            style={{ width: column.width }}
          >
            {column.label}
          </div>
        )

        return <Fragment key={column.date.toISOString()}>{content}</Fragment>
      })}
    </>
  )

  const expandCorner = showExpandButton ? (
    <div className={styles.corner} ref={expandCornerRef}>
      <button
        className={styles.expandButton}
        type="button"
        title="Expand task list"
        aria-label="Expand task list"
        onClick={taskListCollapse.expand}
      >
        {expandIcon ?? <ExpandIcon />}
      </button>
      <Separator />
    </div>
  ) : null

  return (
    <div className={`${styles.header} ${className ?? ''}`}>
      {!isSingleLevel && (
        <div className={`${styles.firstRow} ${styles.firstRowBorder}`}>
          {expandCorner}
          <div className={styles.firstRowBody}>
            <div
              className={styles.rowScroll}
              style={{ transform: translateX }}
            >
              {groupsContent}
            </div>
            {activeGroup && stickyWidth > 0 && (
              <div
                className={styles.stickyGroup}
                style={{ width: stickyWidth }}
              >
                <span className={styles.stickyGroupLabel}>{activeGroup.label}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {isSingleLevel && showExpandButton ? (
        <div className={styles.firstRow}>
          {expandCorner}
          <div
            className={styles.rowScroll}
            style={{ transform: translateX }}
          >
            {columnsContent}
          </div>
        </div>
      ) : (
        <div
          className={styles.level}
          style={{ transform: translateX }}
        >
          {columnsContent}
        </div>
      )}
    </div>
  )
}
