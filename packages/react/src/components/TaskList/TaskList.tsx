import type { TaskId } from '@arktikum/gantt-core'
import type { ReactNode, UIEvent } from 'react'

import { Fragment, useCallback, useLayoutEffect, useRef } from 'react'

import { useGantt, useLayout, useSelection, useTaskCreation, useTaskEditing, useViewport } from '@/hooks/index.ts'
import { useVisibleTasks } from '@/hooks/useVisibleTasks.ts'

import type { TaskListRowProps } from './TaskListRow.tsx'

import styles from './TaskList.module.css'
import { TaskListRow } from './TaskListRow.tsx'

export interface TaskListProps {
  className?: string
  title?: string
  onTaskClick?: (taskId: TaskId) => void
  renderRow?: (props: TaskListRowProps) => ReactNode
}

export function TaskList({ className, title = 'Tasks', onTaskClick, renderRow }: TaskListProps) {
  const controller = useGantt()
  const layout = useLayout()
  const visibleTasks = useVisibleTasks()
  const { viewport, setViewport } = useViewport()
  const { selectTask, selectRange, selectedTaskIds } = useSelection()
  const { editingTaskId, commitEdit, stopEditing } = useTaskEditing()
  const { createTaskAtToday } = useTaskCreation()
  const scrollRef = useRef<HTMLDivElement>(null)
  const isSyncingRef = useRef(false)
  const rafRef = useRef(0)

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

  return (
    <div className={`${styles.taskList} ${className ?? ''}`}>
      <div className={styles.header}>
        <span>{title}</span>
        <button
          className={styles.addButton}
          type="button"
          title="Add task"
          onClick={createTaskAtToday}
        >
          +
        </button>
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
            minWidth: "1px",
            height: layout.totalHeight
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
        </div>
      </div>
    </div>
  )
}
