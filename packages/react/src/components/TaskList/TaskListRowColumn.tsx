import type { TaskId } from '@arktikum/gantt-core'

import { ListItemColumn } from '@arktikum/components-react'

import type { CellSource } from './cells.ts'
import type { TaskListColumn } from './columns.ts'

import { getCell } from './cells.ts'
import { ColumnInput } from './ColumnInput.tsx'
import { getColumnConfig, getColumnWidth, isPropertyColumn } from './columns.ts'
import styles from './TaskListRowColumn.module.css'

export interface ColumnEditingProps {
  activeColumn?: TaskListColumn | null
  isEditingColumn?: boolean
  onColumnChange?: (taskId: TaskId, column: TaskListColumn, value: string) => void
  /** Why the value can't be saved */
  getColumnError?: (taskId: TaskId, column: TaskListColumn, value: string) => string | undefined
  onColumnEditEnd?: () => void
}

interface TaskListRowColumnProps extends ColumnEditingProps, CellSource {
  column: TaskListColumn
}

export function TaskListRowColumn({
  column,
  activeColumn,
  isEditingColumn = false,
  onColumnChange,
  getColumnError,
  onColumnEditEnd,
  ...source
}: TaskListRowColumnProps) {
  const { task, dateFormat, properties } = source
  const width = getColumnWidth(column, dateFormat, properties)
  const isActive = column === activeColumn
  const { text, title, isLate, input } = getCell(column, source)

  if (isActive && isEditingColumn && input) {
    return (
      <ListItemColumn
        className={styles.editing}
        data-column={column}
        width={width}
      >
        <ColumnInput
          {...input}
          label={getColumnConfig(column, properties).name}
          isWide={isPropertyColumn(column)}
          getError={column === 'predecessors' ? (value) => getColumnError?.(task.id, column, value) : undefined}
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
      title={title}
    >
      {text}
    </ListItemColumn>
  )
}
