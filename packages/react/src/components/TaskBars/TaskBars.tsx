import type { GanttController, Task, TaskId, TaskStore } from '@arktikum/gantt-core'
import type { ReactNode } from 'react'

import { startsTooEarly } from '@arktikum/gantt-core'
import { Fragment, useCallback, useRef } from 'react'

import type { MilestoneMarkerProps } from '@/components'
import type { ConnectionSide } from '@/hooks/useConnectionDrag.ts'

import { MilestoneMarker } from '@/components'
import { TaskIsland } from '@/components/TaskIsland/TaskIsland.tsx'
import { useConnectionDragContext, useGanttContext } from '@/context/index.ts'
import {
  useContentOffset,
  useDependencySelection,
  useDrag,
  useLayout,
  useSelection,
  useTaskCreation,
} from '@/hooks/index.ts'
import { useTaskIsland } from '@/hooks/useTaskIsland.ts'
import { useVisibleTasks } from '@/hooks/useVisibleTasks.ts'

import type { SummaryBarProps } from './SummaryBar.tsx'
import type { TaskBarProps } from './TaskBar.tsx'

import { SummaryBar } from './SummaryBar.tsx'
import { TaskBar } from './TaskBar.tsx'
import styles from './TaskBars.module.css'

export interface TaskBarsProps {
  className?: string
  onTaskClick?: (taskId: TaskId) => void
  onTaskDoubleClick?: (taskId: TaskId) => void
  onTaskDragEnd?: (taskId: TaskId, startDate: Date, endDate: Date) => void
  onTaskFinishedChange?: (taskId: TaskId, finished: boolean) => void
  renderTaskBar?: (props: TaskBarProps) => ReactNode
  renderSummaryBar?: (props: SummaryBarProps) => ReactNode
  renderMilestone?: (props: MilestoneMarkerProps) => ReactNode
}

export function TaskBars({
  className,
  onTaskClick,
  onTaskDoubleClick,
  onTaskDragEnd,
  onTaskFinishedChange,
  renderTaskBar,
  renderSummaryBar,
  renderMilestone,
}: TaskBarsProps) {
  const { controller, taskStore, chartEditable, autoScheduling } = useGanttContext()
  const visibleTasks = useVisibleTasks()
  const layout = useLayout()
  const { selectTask, selectRange, selectedTaskIds, clearSelection } = useSelection()
  const selectedId = selectedTaskIds.size === 1 ? [...selectedTaskIds][0]! : null
  const { isIslandOpen, openIsland } = useTaskIsland(selectedId)
  const { clearDependencySelection } = useDependencySelection()
  const { dragState, startDrag } = useDrag(onTaskDragEnd)
  const connectionDrag = useConnectionDragContext()
  const { createTaskAtPosition } = useTaskCreation()
  const containerRef = useRef<HTMLDivElement>(null)
  const backgroundRef = useRef<HTMLDivElement>(null)

  const { offsetX, offsetY } = useContentOffset()

  const handleClick = useCallback(
    (taskId: TaskId, e: React.MouseEvent) => {
      if (e.shiftKey) {
        selectRange(taskId)
      } else {
        const isMultiSelect = e.ctrlKey || e.metaKey
        selectTask(taskId, isMultiSelect)
        if (!isMultiSelect) openIsland(taskId)
      }
      onTaskClick?.(taskId)
    },
    [selectTask, selectRange, openIsland, onTaskClick]
  )

  const handleDoubleClick = useCallback(
    (taskId: TaskId) => {
      onTaskDoubleClick?.(taskId)
      if (chartEditable) controller.startEditing(taskId)
    },
    [onTaskDoubleClick, controller, chartEditable]
  )

  const handleBackgroundClick = useCallback(() => {
    clearSelection()
    clearDependencySelection()
  }, [clearSelection, clearDependencySelection])

  const handleBackgroundDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      if (!backgroundRef.current) return
      const rect = backgroundRef.current.getBoundingClientRect()
      const chartX = e.clientX - rect.left + offsetX
      const chartY = e.clientY - rect.top + offsetY
      createTaskAtPosition(chartX, chartY)
    },
    [offsetX, offsetY, createTaskAtPosition]
  )

  const handleConnectionDragStart = useCallback(
    (taskId: TaskId, side: ConnectionSide, clientX: number, clientY: number) => {
      connectionDrag?.startConnectionDrag(taskId, side, clientX, clientY)
    },
    [connectionDrag]
  )

  const handleTargetEnter = useCallback(
    (taskId: TaskId, side: ConnectionSide) => {
      connectionDrag?.setConnectionTarget(taskId, side)
    },
    [connectionDrag]
  )

  const handleTargetLeave = useCallback(() => {
    connectionDrag?.setConnectionTarget(null, null)
  }, [connectionDrag])

  const isConnectionDragging = connectionDrag?.isConnectionDragging ?? false
  const connectionTargetId = connectionDrag?.connectionDragState?.targetTaskId ?? null

  const selectedTask = selectedId !== null ? visibleTasks.find((it) => it.id === selectedId) : undefined
  const showIsland =
    chartEditable &&
    isIslandOpen &&
    selectedTask != null &&
    selectedTask.task.type === 'task' &&
    dragState == null &&
    !isConnectionDragging

  return (
    <>
      <div
        ref={backgroundRef}
        className={styles.taskBarsBackground}
        onClick={handleBackgroundClick}
        onDoubleClick={chartEditable ? handleBackgroundDoubleClick : undefined}
      />
      <div
        ref={containerRef}
        className={`${styles.taskBars} ${className ?? ''}`}
      >
        {visibleTasks.map((visibleTask) => {
          const task = visibleTask.task
          const isBeingDragged = dragState?.taskId === task.id
          const isTarget = connectionTargetId === task.id
          const isSelected = selectedTaskIds.has(task.id)
          const warning = autoScheduling ? getStartWarning(controller, taskStore, task) : undefined

          if (task.type == 'milestone') {
            const props: MilestoneMarkerProps = {
              task: visibleTask,
              offsetX,
              offsetY,
              isSelected,
              warning,
              isDragging: isBeingDragged,
              onClick: handleClick,
              onDoubleClick: handleDoubleClick,
              onDragStart: chartEditable ? startDrag : undefined,
              onConnectionDragStart: handleConnectionDragStart,
              isConnectionTarget: isTarget,
              isConnectionDragging,
              onTargetEnter: handleTargetEnter,
              onTargetLeave: handleTargetLeave,
            }
            return renderMilestone ? (
              <Fragment key={task.id}>{renderMilestone(props)}</Fragment>
            ) : (
              <MilestoneMarker
                key={task.id}
                {...props}
              />
            )
          }

          if (task.type == 'summary') {
            const props: SummaryBarProps = {
              task: visibleTask,
              offsetX,
              offsetY,
              isSelected,
              onClick: handleClick,
              onDoubleClick: handleDoubleClick,
              onConnectionDragStart: handleConnectionDragStart,
              isConnectionTarget: isTarget,
              isConnectionDragging,
              onTargetEnter: handleTargetEnter,
              onTargetLeave: handleTargetLeave,
            }
            return renderSummaryBar ? (
              <Fragment key={task.id}>{renderSummaryBar(props)}</Fragment>
            ) : (
              <SummaryBar
                key={task.id}
                {...props}
              />
            )
          }

          const props: TaskBarProps = {
            task: visibleTask,
            offsetX,
            offsetY,
            isSelected,
            warning,
            onClick: handleClick,
            onDoubleClick: handleDoubleClick,
            onDragStart: chartEditable ? startDrag : undefined,
            isDragging: isBeingDragged,
            onConnectionDragStart: handleConnectionDragStart,
            isConnectionTarget: isTarget,
            isConnectionDragging,
            onTargetEnter: handleTargetEnter,
            onTargetLeave: handleTargetLeave,
          }
          return renderTaskBar ? (
            <Fragment key={task.id}>{renderTaskBar(props)}</Fragment>
          ) : (
            <TaskBar
              key={task.id}
              {...props}
            />
          )
        })}

        {showIsland && (
          <TaskIsland
            task={selectedTask}
            offsetX={offsetX}
            offsetY={offsetY}
            viewportY={layout.scrollY - offsetY}
            onFinishedChange={onTaskFinishedChange}
          />
        )}
      </div>
    </>
  )
}

/** Auto-scheduling doesn't move pinned tasks, so the user has to see that they start too early */
function getStartWarning(controller: GanttController, taskStore: TaskStore, task: Task): string | undefined {
  const isPinned = task.type !== 'summary' && task.pinned
  return isPinned && startsTooEarly(controller, taskStore, task.id) ? 'Starts earlier than its links allow' : undefined
}
