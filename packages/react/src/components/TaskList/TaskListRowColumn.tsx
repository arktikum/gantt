import type { ITaskComputed, Task, TaskId } from '@arktikum/gantt-core'

import { ListItemColumn } from '@arktikum/components-react'

import type { TaskListColumn } from './columns.ts'

import { ColumnInput } from './ColumnInput.tsx'
import { COLUMNS } from './columns.ts'
import { toDay } from './columnValues.ts'
import { getLastDay } from './getLastDay.ts'
import styles from './TaskListRowColumn.module.css'

const DATE_FORMAT = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
const DURATION_FORMAT = new Intl.NumberFormat(undefined, {
  style: 'unit',
  unit: 'day',
  unitDisplay: 'long',
  maximumFractionDigits: 2,
})
const FULL_DATE_FORMAT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })

export interface ColumnEditingProps {
  activeColumn?: TaskListColumn | null
  isEditingColumn?: boolean
  onColumnChange?: (taskId: TaskId, column: TaskListColumn, value: string) => void
  onColumnEditEnd?: () => void
}

interface TaskListRowColumnProps extends ColumnEditingProps {
  column: TaskListColumn
  task: Task
  dates: ITaskComputed['dates']
  duration: number
}

export function TaskListRowColumn({
  column,
  task,
  dates,
  duration,
  activeColumn,
  isEditingColumn = false,
  onColumnChange,
  onColumnEditEnd,
}: TaskListRowColumnProps) {
  const { name, width } = COLUMNS[column]
  const isActive = column === activeColumn
  const date = getDate(column, dates)

  if (isActive && isEditingColumn) {
    return (
      <ListItemColumn
        className={styles.editing}
        data-column={column}
        width={width}
      >
        <ColumnInput
          type={date ? 'date' : 'number'}
          label={name}
          step={column === 'duration' ? 'any' : undefined}
          value={date ? toDay(date) : getNumber(column, task, duration)}
          onCommit={(value) => onColumnChange?.(task.id, column, value)}
          onEditEnd={() => onColumnEditEnd?.()}
        />
      </ListItemColumn>
    )
  }

  return (
    <ListItemColumn
      className={isActive ? styles.active : styles.cell}
      data-column={column}
      width={width}
      title={date && FULL_DATE_FORMAT.format(date)}
    >
      {date ? DATE_FORMAT.format(date) : getNumberText(column, task, duration)}
    </ListItemColumn>
  )
}

function getDate(column: TaskListColumn, dates: ITaskComputed['dates']): Date | undefined {
  switch (column) {
    case 'start':
      return dates.startDate
    case 'end':
      return getLastDay(dates)
    case 'duration':
    case 'progress':
      return undefined
  }
}

function getNumber(column: TaskListColumn, task: Task, duration: number): string {
  if (column === 'duration') return String(Number(duration.toFixed(2)))
  return task.type === 'task' ? String(task.progress) : ''
}

function getNumberText(column: TaskListColumn, task: Task, duration: number): string | null {
  if (column === 'duration') return task.type === 'milestone' ? null : DURATION_FORMAT.format(duration)
  return task.type === 'task' ? `${task.progress}%` : null
}
