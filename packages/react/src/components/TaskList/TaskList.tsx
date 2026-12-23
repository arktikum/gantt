import type { ITaskCategory, TaskId } from '@arktikum/gantt-core'
import type { ReactNode } from 'react'

import { List } from '@arktikum/components-react'
import { useCallback, useState } from 'react'

import { useTaskListCollapseContext } from '@/context/index.ts'
import { useGantt, useLayout, useSelection, useTaskCreation, useTaskEditing, useViewport } from '@/hooks/index.ts'
import { useTaskStore } from '@/hooks/useGantt.ts'
import { useVisibleTasks } from '@/hooks/useVisibleTasks.ts'

import type { TaskListRowProps } from './TaskListRow.tsx'

import styles from './TaskList.module.css'
import { TaskListRow } from './TaskListRow.tsx'

export interface TaskListProps {
  className?: string
  variant?: 'island' | 'default'
  title?: string
  categories?: readonly ITaskCategory[]
  withHeaderActions?: boolean
  onTaskClick?: (taskId: TaskId) => void
  renderRow?: (props: TaskListRowProps) => ReactNode
  minWidth?: number
  maxWidth?: number
  width?: number
  onWidthChange?: (width: number) => void
  collapseIcon?: ReactNode
}

export function TaskList({
  className,
  title = 'Tasks',
  categories,
  withHeaderActions,
  onTaskClick,
  renderRow,
  variant,
  minWidth = 160,
  maxWidth = 600,
  width,
  onWidthChange,
  collapseIcon,
}: TaskListProps) {
  const controller = useGantt()
  const taskStore = useTaskStore()
  const layout = useLayout()
  const visibleTasks = useVisibleTasks()
  const { viewport, setViewport } = useViewport()
  const { selectTask, selectRange, selectedTaskIds } = useSelection()
  const { editingTaskId, commitEdit, stopEditing } = useTaskEditing()
  const { createTaskAtToday } = useTaskCreation()
  const taskListCollapse = useTaskListCollapseContext()
  const [draggedId, setDraggedId] = useState<TaskId | null>(null)
  const [dropTarget, setDropTarget] = useState<{ taskId: TaskId; position: 'before' | 'after' } | null>(null)

  const handleRowClick = useCallback(
    (taskId: TaskId, e: React.MouseEvent) => {
      if (e.shiftKey) {
        selectRange(taskId)
      } else {
        selectTask(taskId, e.ctrlKey || e.metaKey)
      }
      onTaskClick?.(taskId)

      const task = controller.visibleTasks.find((t) => t.id === taskId)
      if (!task) return

      const { bar } = task.layout
      const { x, width } = controller.viewport
      if (bar.x < x || bar.x + bar.width > x + width) {
        controller.scrollToTask(taskId)
      }
    },
    [selectTask, selectRange, onTaskClick, controller]
  )

  const handleToggleCollapse = useCallback(
    (taskId: TaskId, e: React.MouseEvent) => {
      e.stopPropagation()
      controller.toggleCollapse(taskId)
    },
    [controller]
  )

  const handleDragStart = useCallback((taskId: TaskId, e: React.DragEvent<HTMLDivElement>) => {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(taskId))
    setDraggedId(taskId)
  }, [])

  const handleDragOver = useCallback(
    (taskId: TaskId, e: React.DragEvent<HTMLDivElement>) => {
      if (draggedId === null || draggedId === taskId) return
      // Don't allow dropping into the dragged task's own subtree.
      if (taskStore.ancestors(taskId).includes(draggedId)) return

      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'

      const rect = e.currentTarget.getBoundingClientRect()
      const position: 'before' | 'after' = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
      setDropTarget({ taskId, position })
    },
    [draggedId, taskStore]
  )

  const handleDrop = useCallback(
    (targetId: TaskId, e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      e.stopPropagation()

      if (draggedId === null || draggedId === targetId) return
      if (taskStore.ancestors(targetId).includes(draggedId)) return

      const targetTask = taskStore.get(targetId)
      if (!targetTask) return

      const position = dropTarget?.taskId === targetId ? dropTarget.position : 'before'
      const parentId = targetTask.parentId
      let beforeId: TaskId | null = targetId

      if (position === 'after') {
        const siblings = taskStore.getSiblings(targetId)
        const index = siblings.indexOf(targetId)
        beforeId = index >= 0 && index < siblings.length - 1 ? siblings[index + 1]! : null
      }

      controller.moveTask(draggedId, parentId, beforeId)

      setDraggedId(null)
      setDropTarget(null)
    },
    [draggedId, dropTarget, taskStore, controller]
  )

  const handleDragEnd = useCallback(() => {
    setDraggedId(null)
    setDropTarget(null)
  }, [])

  const handleCommitEdit = useCallback(
    (taskId: TaskId, name: string) => {
      commitEdit(taskId, name)
    },
    [commitEdit]
  )

  const handleCancelEdit = useCallback(
    (_taskId: TaskId) => {
      stopEditing()
    },
    [stopEditing]
  )

  const headerActions = (
    <button
      className={styles.addButton}
      type="button"
      title="Add task"
      onClick={createTaskAtToday}
    >
      +
    </button>
  )

  return (
    <List
      className={className}
      variant={variant}
      title={title}
      headerActions={withHeaderActions ? headerActions : undefined}
      collapsible={taskListCollapse?.collapsible === true}
      collapsed={taskListCollapse?.collapsed === true}
      onCollapse={taskListCollapse?.collapse}
      collapseIcon={collapseIcon}
      items={visibleTasks}
      getItemId={(row) => row.id}
      totalHeight={layout.totalHeight}
      scrollTop={viewport.y}
      onScrollTopChange={(y) => setViewport({ y })}
      dropIndicator={dropTarget ? { itemId: dropTarget.taskId, position: dropTarget.position } : null}
      minWidth={minWidth}
      maxWidth={maxWidth}
      width={width}
      onWidthChange={onWidthChange}
      renderItem={(row, _index, meta) => {
        const rowProps: TaskListRowProps = {
          task: row.task,
          category: categories?.find((it) => it.id === row.task.categoryId),
          level: row.level,
          y: row.layout.y - viewport.y * layout.scaleY,
          isSelected: selectedTaskIds.has(row.id),
          isEditing: editingTaskId === row.id,
          isCollapsed: row.isCollapsed,
          hasChildren: row.children.length > 0,
          dropPosition: meta.dropPosition,
          onClick: handleRowClick,
          onToggleCollapse: handleToggleCollapse,
          onCommitEdit: handleCommitEdit,
          onCancelEdit: handleCancelEdit,
          draggable: editingTaskId !== row.id,
          onDragStart: handleDragStart,
          onDragOver: handleDragOver,
          onDrop: handleDrop,
          onDragEnd: handleDragEnd,
        }
        return renderRow ? renderRow(rowProps) : <TaskListRow {...rowProps} />
      }}
    />
  )
}
