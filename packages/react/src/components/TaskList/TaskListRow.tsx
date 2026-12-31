import type { ITaskCategory, ITaskComputed, TaskId } from '@arktikum/gantt-core'
import type { CSSProperties } from 'react'

import { EditIcon, ListItem, MenuItem, TrashIcon } from '@arktikum/components-react'
import { Task } from '@arktikum/gantt-core'
import { memo } from 'react'

import { MilestoneIcon } from '@/components/icons/MilestoneIcon.tsx'

import type { TaskListColumn } from './columns.ts'

import styles from './TaskListRow.module.css'
import { TaskListRowColumn } from './TaskListRowColumn.tsx'

export interface TaskListRowProps {
  task: Task
  /** Unlike the dates of `task`, they are also known for a summary */
  dates: ITaskComputed['dates']
  columns?: readonly TaskListColumn[]
  category?: ITaskCategory
  level: number
  y: number
  isSelected: boolean
  isEditing: boolean
  isCollapsed: boolean
  hasChildren: boolean
  dropPosition?: 'before' | 'after' | null
  onClick: (taskId: TaskId, e: React.MouseEvent) => void
  onNavigate?: (taskId: TaskId, e: React.MouseEvent) => void
  onToggleCollapse: (taskId: TaskId, e: React.MouseEvent) => void
  onCommitEdit: (taskId: TaskId, name: string) => void
  onCancelEdit: (taskId: TaskId) => void
  /** Together with `onRemove`, adds a menu to the row */
  onEdit?: (taskId: TaskId) => void
  onRemove?: (taskId: TaskId) => void
  draggable?: boolean
  onDragStart?: (taskId: TaskId, e: React.DragEvent<HTMLDivElement>) => void
  onDragOver?: (taskId: TaskId, e: React.DragEvent<HTMLDivElement>) => void
  onDrop?: (taskId: TaskId, e: React.DragEvent<HTMLDivElement>) => void
  onDragEnd?: () => void
}

export const TaskListRow = memo(function TaskListRow({
  task,
  dates,
  columns,
  category,
  level,
  y,
  isSelected,
  isEditing,
  isCollapsed,
  hasChildren,
  dropPosition,
  onClick,
  onNavigate,
  onToggleCollapse,
  onCommitEdit,
  onCancelEdit,
  onEdit,
  onRemove,
  draggable,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: TaskListRowProps) {
  return (
    <ListItem
      id={task.id}
      level={level}
      y={y}
      name={task.name}
      icon={
        <>
          {task.type === 'milestone' && (
            <MilestoneIcon className={columns ? styles.milestoneIconAfterColumns : styles.milestoneIcon} />
          )}
          {category && (
            <span
              className={styles.categoryDot}
              style={{ '--category-color': category.color } as CSSProperties}
              title={category.title}
            />
          )}
        </>
      }
      menuItems={
        onEdit &&
        onRemove && (
          <>
            <MenuItem
              icon={<EditIcon />}
              onClick={() => onEdit(task.id)}
            >
              Edit
            </MenuItem>
            <MenuItem
              icon={<TrashIcon />}
              onClick={() => onRemove(task.id)}
            >
              Remove
            </MenuItem>
          </>
        )
      }
      isSelected={isSelected}
      isEditing={isEditing}
      isCollapsed={isCollapsed}
      hasChildren={hasChildren}
      dropPosition={dropPosition}
      onClick={onClick}
      onNavigate={onNavigate}
      onToggleCollapse={onToggleCollapse}
      onCommitEdit={onCommitEdit}
      onCancelEdit={onCancelEdit}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
    >
      {columns?.map((column) => (
        <TaskListRowColumn
          key={column}
          column={column}
          task={task}
          dates={dates}
        />
      ))}
    </ListItem>
  )
})
