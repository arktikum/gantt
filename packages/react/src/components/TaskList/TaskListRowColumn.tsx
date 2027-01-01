import type { ITaskComputed, Task, TaskId } from '@arktikum/gantt-core'

import { ListItemColumn } from '@arktikum/components-react'
import { toDay } from '@arktikum/gantt-core'

import type { TaskListColumn } from './columns.ts'
import type { TaskListDateFormat } from './dateFormats.ts'

import { ColumnInput } from './ColumnInput.tsx'
import { COLUMNS, getColumnWidth } from './columns.ts'
import { getShownEnd } from './columnValues.ts'
import { formatDate, showsTime } from './dateFormats.ts'
import styles from './TaskListRowColumn.module.css'

const DURATION_OPTIONS = { style: 'unit', unit: 'day', unitDisplay: 'long', maximumFractionDigits: 2 } as const
const DURATION_FORMAT = new Intl.NumberFormat(undefined, DURATION_OPTIONS)
const DELAY_FORMAT = new Intl.NumberFormat(undefined, { ...DURATION_OPTIONS, signDisplay: 'exceptZero' })
const FULL_DATE_FORMAT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })

export interface ColumnEditingProps {
  activeColumn?: TaskListColumn | null
  isEditingColumn?: boolean
  onColumnChange?: (taskId: TaskId, column: TaskListColumn, value: string) => void
  /** Why the value can't be saved */
  getColumnError?: (taskId: TaskId, column: TaskListColumn, value: string) => string | undefined
  onColumnEditEnd?: () => void
}

interface TaskListRowColumnProps extends ColumnEditingProps {
  column: TaskListColumn
  task: Task
  dates: ITaskComputed['dates']
  duration: number
  predecessors: string
  baselineDates?: ITaskComputed['dates']
  delay?: number
  dateFormat: TaskListDateFormat
}

export function TaskListRowColumn({
  column,
  task,
  dates,
  duration,
  predecessors,
  baselineDates,
  delay,
  dateFormat,
  activeColumn,
  isEditingColumn = false,
  onColumnChange,
  getColumnError,
  onColumnEditEnd,
}: TaskListRowColumnProps) {
  const { name } = COLUMNS[column]
  const width = getColumnWidth(column, dateFormat)
  const isActive = column === activeColumn
  const date = getDate(column, dates, baselineDates)
  const withTime = date !== undefined && showsTime(date, dateFormat)
  const isText = column === 'predecessors'
  const isLate = column === 'delay' && delay !== undefined && delay > 0

  if (isActive && isEditingColumn) {
    return (
      <ListItemColumn
        className={styles.editing}
        data-column={column}
        width={width}
      >
        <ColumnInput
          type={withTime ? 'datetime-local' : date ? 'date' : isText ? 'text' : 'number'}
          label={name}
          step={column === 'duration' ? 'any' : undefined}
          value={
            withTime ? toMinutes(date) : date ? toDay(date) : isText ? predecessors : getNumber(column, task, duration)
          }
          getError={isText ? (value) => getColumnError?.(task.id, column, value) : undefined}
          onCommit={(value) => onColumnChange?.(task.id, column, value)}
          onEditEnd={() => onColumnEditEnd?.()}
        />
      </ListItemColumn>
    )
  }

  return (
    <ListItemColumn
      className={`${isActive ? styles.active : styles.cell} ${isLate ? styles.late : ''}`}
      data-column={column}
      width={width}
      title={date ? FULL_DATE_FORMAT.format(date) : isText ? predecessors : undefined}
    >
      {date ? formatDate(date, dateFormat) : isText ? predecessors : getNumberText(column, task, duration, delay)}
    </ListItemColumn>
  )
}

function getDate(
  column: TaskListColumn,
  dates: ITaskComputed['dates'],
  baselineDates?: ITaskComputed['dates']
): Date | undefined {
  switch (column) {
    case 'start':
      return dates.startDate
    case 'end':
      return getShownEnd(dates)
    case 'baselineStart':
      return baselineDates?.startDate
    case 'baselineEnd':
      return baselineDates && getShownEnd(baselineDates)
    case 'duration':
    case 'progress':
    case 'predecessors':
    case 'delay':
      return undefined
  }
}

/** Like 2024-01-05T14:20 */
function toMinutes(date: Date): string {
  return date.toISOString().slice(0, 16)
}

function getNumber(column: TaskListColumn, task: Task, duration: number): string {
  if (column === 'duration') return String(Number(duration.toFixed(2)))
  return task.type === 'task' ? String(task.progress) : ''
}

function getNumberText(column: TaskListColumn, task: Task, duration: number, delay?: number): string | null {
  if (column === 'duration') return task.type === 'milestone' ? null : DURATION_FORMAT.format(duration)
  if (column === 'delay') return delay === undefined ? null : DELAY_FORMAT.format(delay)
  return column === 'progress' && task.type === 'task' ? `${task.progress}%` : null
}
