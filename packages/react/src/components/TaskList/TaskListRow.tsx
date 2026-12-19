import type { TaskId } from '@arktikum/gantt-core'

import { Task } from '@arktikum/gantt-core'
import { memo, useCallback, useEffect, useRef, useState } from 'react'

import styles from './TaskListRow.module.css'
import { MilestoneIcon } from '@/components/icons/MilestoneIcon.tsx'

export interface TaskListRowProps {
  task: Task
  level: number
  y: number
  isSelected: boolean
  isEditing: boolean
  isCollapsed: boolean
  hasChildren: boolean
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
  const inputRef = useRef<HTMLInputElement>(null)
  const [editValue, setEditValue] = useState(task.name)

  useEffect(() => {
    if (isEditing) {
      setEditValue(task.name)
      requestAnimationFrame(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
      })
    }
  }, [isEditing, task.name])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        onCommitEdit(task.id, (e.target as HTMLInputElement).value)
      } else if (e.key === 'Escape') {
        e.preventDefault()
        onCancelEdit(task.id)
      }
    },
    [task.id, onCommitEdit, onCancelEdit]
  )

  const handleBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      onCommitEdit(task.id, e.target.value)
    },
    [task.id, onCommitEdit]
  )

  const rowClasses = [styles.row]
  if (isSelected) rowClasses.push(styles.selected)

  const nameClasses = [styles.taskName]
  if (task.type === 'summary') nameClasses.push(styles.summary)
  if (task.type === 'milestone') nameClasses.push(styles.milestone)

  const expandClasses = [styles.expandButton]
  if (!hasChildren) expandClasses.push(styles.hidden)
  if (isCollapsed) expandClasses.push(styles.collapsed)

  return (
    <div
      className={rowClasses.join(' ')}
      style={{
        position: 'absolute',
        top: y,
        left: 0,
        right: 0,
        paddingLeft: 8 + level * 20,
      }}
      draggable={draggable === true && !isEditing}
      onDragStart={(e) => onDragStart?.(task.id, e)}
      onDragOver={(e) => onDragOver?.(task.id, e)}
      onDrop={(e) => onDrop?.(task.id, e)}
      onDragEnd={onDragEnd}
      onClick={(e) => onClick(task.id, e)}
    >
      <button
        className={expandClasses.join(' ')}
        onClick={(e) => onToggleCollapse(task.id, e)}
        tabIndex={-1}
      >
        <svg
          className={styles.chevron}
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {isEditing ? (
        <input
          ref={inputRef}
          className={styles.editInput}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
        />
      ) : (
        <span className={nameClasses.join(' ')}>{task.name}</span>
      )}
      {task.type === 'milestone' && (
        <MilestoneIcon className={styles.milestoneIcon}/>
      )}
    </div>
  )
})
