import type { TaskId } from '@arktikum/gantt-core'
import type { ReactNode, UIEvent } from 'react'

import { Fragment, useCallback, useLayoutEffect, useRef, useState } from 'react'

import { CollapseIcon } from '@/components/icons/index.ts'
import { useTaskListCollapseContext } from '@/context/index.ts'
import { useGantt, useLayout, useSelection, useTaskCreation, useTaskEditing, useViewport } from '@/hooks/index.ts'
import { useTaskStore } from '@/hooks/useGantt.ts'
import { useVisibleTasks } from '@/hooks/useVisibleTasks.ts'

import type { TaskListRowProps } from './TaskListRow.tsx'

import styles from './TaskList.module.css'
import { TaskListRow } from './TaskListRow.tsx'

export interface TaskListProps {
  className?: string
  title?: string
  onTaskClick?: (taskId: TaskId) => void
  renderRow?: (props: TaskListRowProps) => ReactNode
  minWidth?: number
  maxWidth?: number
  onWidthChange?: (width: number) => void
  collapseIcon?: ReactNode
}

export function TaskList({
  className,
  title = 'Tasks',
  onTaskClick,
  renderRow,
  minWidth = 160,
  maxWidth = 600,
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
  const scrollRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const resizeDragRef = useRef<{ startX: number; startWidth: number } | null>(null)
  const [width, setWidth] = useState<number | null>(null)
  const [draggedId, setDraggedId] = useState<TaskId | null>(null)
  const [dropTarget, setDropTarget] = useState<{ taskId: TaskId; position: 'before' | 'after' } | null>(null)
  const isSyncingRef = useRef(false)
  const rafRef = useRef(0)
  const taskListCollapse = useTaskListCollapseContext()

  // Sync scroll position with viewport (useLayoutEffect to avoid visible jitter).
  // Exact comparison avoids the ~1px quantization jumps during momentum deceleration.
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (el && el.scrollTop !== viewport.y) {
      isSyncingRef.current = true
      el.scrollTop = viewport.y
    }
  }, [viewport.y])

  const handleScroll = useCallback(
    (e: UIEvent<HTMLDivElement>) => {
      // Skip scroll events caused by programmatic sync
      if (isSyncingRef.current) {
        isSyncingRef.current = false
        return
      }

      const target = e.currentTarget
      cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(() => {
        setViewport({ y: target.scrollTop })
      })
    },
    [setViewport]
  )

  const handleResizePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const el = listRef.current
    if (!el) return

    e.preventDefault()
    resizeDragRef.current = {
      startX: e.clientX,
      startWidth: el.getBoundingClientRect().width,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }, [])

  const handleResizePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = resizeDragRef.current
      if (!drag) return

      const next = Math.min(maxWidth, Math.max(minWidth, drag.startWidth + e.clientX - drag.startX))
      setWidth(next)
    },
    [minWidth, maxWidth]
  )

  const handleResizePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = resizeDragRef.current
      resizeDragRef.current = null

      if (drag) {
        const next = Math.min(maxWidth, Math.max(minWidth, drag.startWidth + e.clientX - drag.startX))
        setWidth(next)
        onWidthChange?.(next)
      }

      e.currentTarget.releasePointerCapture?.(e.pointerId)
    },
    [minWidth, maxWidth, onWidthChange]
  )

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

  const indicatorY = dropTarget
    ? (() => {
        const target = visibleTasks.find((row) => row.id === dropTarget.taskId)
        if (!target) return null
        const top = target.layout.y - viewport.y * layout.scaleY
        return dropTarget.position === 'before' ? top : top + controller.getRowHeight()
      })()
    : null

  if (taskListCollapse?.collapsible && taskListCollapse.collapsed) {
    return null
  }

  return (
    <div
      ref={listRef}
      className={`${styles.taskList} ${className ?? ''}`}
      style={width !== null ? { width: `${width}px`, minWidth: `${width}px` } : undefined}
    >
      <div className={styles.header}>
        <span>{title}</span>
        <div className={styles.headerActions}>
          <button
            className={styles.addButton}
            type="button"
            title="Add task"
            onClick={createTaskAtToday}
          >
            +
          </button>
          {taskListCollapse?.collapsible && (
            <button
              className={styles.collapseButton}
              type="button"
              title="Collapse task list"
              aria-label="Collapse task list"
              onClick={taskListCollapse.collapse}
            >
              {collapseIcon ?? <CollapseIcon />}
            </button>
          )}
        </div>
      </div>
      <div
        ref={scrollRef}
        className={styles.rows}
        onScroll={handleScroll}
      >
        <div
          className={styles.rowsContent}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            minWidth: '1px',
            height: layout.totalHeight,
          }}
        ></div>
        <div
          style={{
            position: 'sticky',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            zIndex: 1,
          }}
        >
          {visibleTasks.map((row) => {
            const rowProps: TaskListRowProps = {
              task: row.task,
              level: row.level,
              y: row.layout.y - viewport.y * layout.scaleY,
              isSelected: selectedTaskIds.has(row.id),
              isEditing: editingTaskId === row.id,
              isCollapsed: row.isCollapsed,
              hasChildren: row.children.length > 0,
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
            return renderRow ? (
              <Fragment key={row.id}>{renderRow(rowProps)}</Fragment>
            ) : (
              <TaskListRow
                key={row.id}
                {...rowProps}
              />
            )
          })}
          {dropTarget && indicatorY !== null && (
            <div
              className={styles.dropIndicator}
              style={{ top: indicatorY }}
            />
          )}
        </div>
      </div>
      <div
        className={styles.resizeHandle}
        onPointerDown={handleResizePointerDown}
        onPointerMove={handleResizePointerMove}
        onPointerUp={handleResizePointerUp}
      />
    </div>
  )
}
