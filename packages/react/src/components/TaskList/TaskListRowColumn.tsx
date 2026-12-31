import type { ITaskComputed, ITaskUpdate, Task, TaskId } from '@arktikum/gantt-core'

import { ListItemColumn } from '@arktikum/components-react'

import type { TaskListColumn } from './columns.ts'

import { ColumnInput } from './ColumnInput.tsx'
import { COLUMNS } from './columns.ts'
import { getColumnUpdate, toDay } from './columnValues.ts'
import { getLastDay } from './getLastDay.ts'
import styles from './TaskListRowColumn.module.css'

const DATE_FORMAT = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
const FULL_DATE_FORMAT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })

export interface ColumnEditingProps {
  activeColumn?: TaskListColumn | null
  isEditingColumn?: boolean
  onColumnChange?: (taskId: TaskId, updates: ITaskUpdate) => void
  onColumnEditEnd?: () => void
}

interface TaskListRowColumnProps extends ColumnEditingProps {
  column: TaskListColumn
  task: Task
  dates: ITaskComputed['dates']
}

export function TaskListRowColumn({
  column,
  task,
  dates,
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
          value={date ? toDay(date) : getProgress(task)}
          onCommit={(value) => onColumnChange?.(task.id, getColumnUpdate(column, value, dates))}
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
      {date ? DATE_FORMAT.format(date) : task.type === 'task' && `${getProgress(task)}%`}
    </ListItemColumn>
  )
}

function getDate(column: TaskListColumn, dates: ITaskComputed['dates']): Date | undefined {
  switch (column) {
    case 'start':
      return dates.startDate
    case 'end':
      return getLastDay(dates)
    case 'progress':
      return undefined
  }
}

function getProgress(task: Task): string {
  return task.type === 'task' ? String(task.progress) : ''
}
