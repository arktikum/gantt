import type { TaskId } from '@arktikum/gantt-core'

import { Task } from '@arktikum/gantt-core'
import { memo } from 'react'

import { MilestoneIcon } from '@/components/icons/MilestoneIcon.tsx'
import { ListItem } from '@/components/List/ListItem.tsx'

import styles from './TaskListRow.module.css'

export interface TaskListRowProps {
  task: Task
  level: number
  y: number
  isSelected: boolean
  isEditing: boolean
  isCollapsed: boolean
  hasChildren: boolean
  dropPosition?: 'before' | 'after' | null
  onClick: (taskId: TaskId, e: React.MouseEvent) => void
  onToggleCollapse: (taskId: TaskId, e: React.MouseEvent) => void
  onCommitEdit: (taskId: TaskId, name: string) => void
  onCancelEdit: (taskId: TaskId) => void
  draggable?: boolean
  onDragStart?: (taskId: TaskId, e: React.DragEvent<HTMLDivElement>) => void
  onDragOver?: (taskId: TaskId, e: React.DragEvent<HTMLDivElement>) => void
  onDrop?: (taskId: TaskId, e: React.DragEvent<HTMLDivElement>) => void
  onDragEnd?: () => void
}

export const TaskListRow = memo(function TaskListRow({
  task,
  level,
  y,
  isSelected,
  isEditing,
  isCollapsed,
  hasChildren,
  dropPosition,
  onClick,
  onToggleCollapse,
  onCommitEdit,
  onCancelEdit,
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
      icon={task.type === 'milestone' ? <MilestoneIcon className={styles.milestoneIcon} /> : undefined}
      isSelected={isSelected}
      isEditing={isEditing}
      isCollapsed={isCollapsed}
      hasChildren={hasChildren}
      dropPosition={dropPosition}
      onClick={onClick}
      onToggleCollapse={onToggleCollapse}
      onCommitEdit={onCommitEdit}
      onCancelEdit={onCancelEdit}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
    />
  )
})
