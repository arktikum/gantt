import type { ListDropPosition } from '@arktikum/components-react'
import type { ITaskCategory, ITaskComputed, ITaskProperty, TaskId } from '@arktikum/gantt-core'
import type { CSSProperties } from 'react'

import { ListItem } from '@arktikum/components-react'
import { Task } from '@arktikum/gantt-core'
import { memo } from 'react'

import type { PropertyValues } from '@/hooks/usePropertyValues.ts'

import { MilestoneIcon } from '@/components/icons/MilestoneIcon.tsx'

import type { TaskListColumn } from './columns.ts'
import type { TaskListDateFormat } from './dateFormats.ts'
import type { ColumnEditingProps } from './TaskListRowColumn.tsx'

import styles from './TaskListRow.module.css'
import { TaskListRowColumn } from './TaskListRowColumn.tsx'
import { TaskMenuItems } from './TaskMenuItems.tsx'

const NO_PROPERTIES: readonly ITaskProperty[] = []

export interface TaskListRowProps extends ColumnEditingProps {
  task: Task
  /** Unlike the dates of `task`, they are also known for a summary */
  dates: ITaskComputed['dates']
  /** In working days */
  duration: number
  missesDeadline?: boolean
  /** Less is done than planned until today */
  isLate?: boolean
  /** In working days, how much later the task can end. Negative if it's already too late. */
  slack?: number
  /** In percents, also for a summary */
  progress?: number
  /** Like "3, 5SS+2 days", with the row numbers of the tasks */
  predecessors?: string
  /** The saved dates of the baseline, if the task is in it */
  baselineDates?: ITaskComputed['dates']
  /** In working days, compared to the end in the baseline */
  delay?: number
  /** Shown at the left side of the row */
  rowNumber?: number
  columns?: readonly TaskListColumn[]
  /** `'short'` by default */
  dateFormat?: TaskListDateFormat
  /** The custom properties that `columns` can show */
  properties?: readonly ITaskProperty[]
  propertyValues?: PropertyValues
  baselinePropertyValues?: PropertyValues
  category?: ITaskCategory
  level: number
  y: number
  isSelected: boolean
  isEditing: boolean
  isCollapsed: boolean
  /** A summary that doesn't match is gray, it only shows the place of its subtasks */
  matchesFilter?: boolean
  hasChildren: boolean
  dropPosition?: ListDropPosition | null
  onClick: (taskId: TaskId, e: React.MouseEvent) => void
  onNavigate?: (taskId: TaskId, e: React.MouseEvent) => void
  onToggleCollapse: (taskId: TaskId, e: React.MouseEvent) => void
  onCommitEdit: (taskId: TaskId, name: string) => void
  onCancelEdit: (taskId: TaskId) => void
  /** Opens the task editor. Adds a menu to the row. */
  onEdit?: (taskId: TaskId) => void
  focusList?: () => void
  draggable?: boolean
  onDragStart?: (taskId: TaskId, e: React.DragEvent<HTMLDivElement>) => void
  onDragOver?: (taskId: TaskId, e: React.DragEvent<HTMLDivElement>) => void
  onDrop?: (taskId: TaskId, e: React.DragEvent<HTMLDivElement>) => void
  onDragEnd?: () => void
}

export const TaskListRow = memo(function TaskListRow({
  task,
  dates,
  duration,
  missesDeadline,
  isLate,
  slack,
  progress,
  predecessors = '',
  baselineDates,
  delay,
  rowNumber,
  columns,
  dateFormat = 'short',
  properties = NO_PROPERTIES,
  propertyValues,
  baselinePropertyValues,
  category,
  level,
  y,
  isSelected,
  isEditing,
  isCollapsed,
  matchesFilter = true,
  hasChildren,
  dropPosition,
  onClick,
  onNavigate,
  onToggleCollapse,
  onCommitEdit,
  onCancelEdit,
  onEdit,
  focusList,
  activeColumn,
  isEditingColumn,
  onColumnChange,
  getColumnError,
  onColumnEditEnd,
  draggable,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: TaskListRowProps) {
  const row = (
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
        onEdit && (
          <TaskMenuItems
            taskId={task.id}
            onEdit={onEdit}
            focusList={focusList}
          />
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
      {rowNumber !== undefined && <span className={styles.rowNumber}>{rowNumber}</span>}
      {columns?.map((column) => (
        <TaskListRowColumn
          key={column}
          column={column}
          task={task}
          dates={dates}
          duration={duration}
          missesDeadline={missesDeadline}
          isLate={isLate}
          slack={slack}
          progress={progress}
          predecessors={predecessors}
          baselineDates={baselineDates}
          delay={delay}
          dateFormat={dateFormat}
          properties={properties}
          propertyValues={propertyValues}
          baselinePropertyValues={baselinePropertyValues}
          activeColumn={activeColumn}
          isEditingColumn={isEditingColumn}
          onColumnChange={onColumnChange}
          getColumnError={getColumnError}
          onColumnEditEnd={onColumnEditEnd}
        />
      ))}
    </ListItem>
  )

  return matchesFilter ? row : <div className={styles.notMatching}>{row}</div>
})
