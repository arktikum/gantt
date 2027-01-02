import type { ListDropPosition } from '@arktikum/components-react'
import type { ITaskCategory, ITaskComputed, ITaskProperty, TaskId, TaskStore } from '@arktikum/gantt-core'
import type { ReactNode } from 'react'

import { CollapseIcon, IconButton, List, ListHeader, ListHeaderColumn, Sidebar } from '@arktikum/components-react'
import { getPredecessorsError, getPredecessorsText, setPredecessors } from '@arktikum/gantt-core'
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import type { TaskGrouping } from '@/hooks/index.ts'

import { TaskEditor } from '@/components/TaskEditor/index.ts'
import { setPropertyValue } from '@/components/TaskEditor/propertyValues.ts'
import { getNewDeadline } from '@/components/TaskEditor/taskDates.ts'
import { useGanttContext, useTaskListCollapseContext } from '@/context/index.ts'
import {
  useAutoScheduling,
  useContentOffset,
  useLayout,
  useSelection,
  useTaskCreation,
  useTaskEditing,
} from '@/hooks/index.ts'
import { usePinnedAxes } from '@/hooks/usePinnedAxes.ts'
import { getAllPropertyValues, usePropertyValues } from '@/hooks/usePropertyValues.ts'
import { useScrollSync } from '@/hooks/useScrollSync.ts'
import { useVisibleTasks } from '@/hooks/useVisibleTasks.ts'

import type { TaskListColumn } from './columns.ts'
import type { TaskListDateFormat } from './dateFormats.ts'
import type { TaskFilter } from './taskFilter.ts'
import type { TaskListRowProps } from './TaskListRow.tsx'

import { AddTaskMenu } from './AddTaskMenu.tsx'
import {
  getBaselineColumns,
  getColumnConfig,
  getColumnsWidth,
  getColumnWidth,
  getPropertyColumns,
  hasRowNumbers,
  isPropertyColumn,
  parsePropertyColumn,
  PLAN_COLUMNS,
  ROW_NUMBERS_WIDTH,
} from './columns.ts'
import { ColumnsMenu } from './ColumnsMenu.tsx'
import { getColumnUpdate, getDelay } from './columnValues.ts'
import { getDroppedTaskPosition, getDropPosition } from './dropPosition.ts'
import { FilterMenu } from './FilterMenu.tsx'
import { FilterStatus } from './FilterStatus.tsx'
import { FormatMenu } from './FormatMenu.tsx'
import { getFilterPredicate } from './taskFilter.ts'
import styles from './TaskList.module.css'
import { TaskListRow } from './TaskListRow.tsx'
import { useActiveCell } from './useActiveCell.ts'

const DEFAULT_WIDTH = 250
const DEFAULT_MIN_WIDTH = 160
const DEFAULT_MAX_WIDTH = 600

const SCROLL_AXES = ['y'] as const

// The rows are virtualized here, so the list gets them as a single item and just scrolls it natively.
const LIST_ITEMS = ['rows'] as const

const NO_CATEGORIES: readonly ITaskCategory[] = []
const NO_PROPERTIES: readonly ITaskProperty[] = []

export interface TaskListProps {
  className?: string
  variant?: 'island' | 'default'
  title?: string
  categories?: readonly ITaskCategory[]
  /**
   * Custom properties of the tasks, which the task editor and `columns` like `property:cost` show.
   * Pass the same array in every render.
   */
  properties?: readonly ITaskProperty[]
  /** Lets the user add, edit and delete `properties` if the Gantt is `editable`, in a dialog that the menu of `onColumnsChange` opens. */
  onPropertiesChange?: (properties: ITaskProperty[]) => void
  /** Columns after the name, in the given order. They make the default `width`, `minWidth` and `maxWidth` larger. */
  columns?: readonly TaskListColumn[]
  /** Adds a menu to the header where the user shows and hides `columns`. */
  onColumnsChange?: (columns: TaskListColumn[]) => void
  /**
   * Hides the other tasks. They are checked when the filter changes, not when the tasks do,
   * so pass the same object until the user changes it, and `{}` to show all tasks.
   */
  filter?: TaskFilter
  /** Adds a menu to the header where the user changes `filter`. */
  onFilterChange?: (filter: TaskFilter) => void
  /** The chosen grouping in the menu. `useGrouping` groups the tasks. */
  groupBy?: TaskGrouping | null
  /** Adds "Group by" to the menu of `onFilterChange`. */
  onGroupByChange?: (groupBy: TaskGrouping | null) => void
  /** How the date columns look, `'short'` by default. `'dateTime'` also lets the user edit the times. */
  dateFormat?: TaskListDateFormat
  /** Adds a menu to the header where the user chooses `dateFormat`. */
  onDateFormatChange?: (dateFormat: TaskListDateFormat) => void
  /** The saved tasks that the baseline columns compare the plan with. Without them, these columns are hidden. */
  baselineStore?: TaskStore
  onTaskClick?: (taskId: TaskId) => void
  onNavigate?: (taskId: TaskId, e: React.MouseEvent) => void
  renderRow?: (props: TaskListRowProps) => ReactNode
  minWidth?: number
  maxWidth?: number
  width?: number
  onWidthChange?: (width: number) => void
  collapseIcon?: ReactNode
  emptyPlaceholder?: ReactNode
}

export function TaskList({
  className,
  title,
  categories,
  properties = NO_PROPERTIES,
  onPropertiesChange,
  columns: chosenColumns,
  onColumnsChange,
  filter,
  onFilterChange,
  groupBy = null,
  onGroupByChange,
  dateFormat = 'short',
  onDateFormatChange,
  baselineStore,
  onTaskClick,
  onNavigate,
  renderRow,
  variant,
  minWidth,
  maxWidth,
  width,
  onWidthChange,
  collapseIcon,
  emptyPlaceholder,
}: TaskListProps) {
  const { controller, taskStore, editable, chartEditable } = useGanttContext()
  const schedule = useAutoScheduling()
  const layout = useLayout()
  const visibleTasks = useVisibleTasks()
  const { offsetY } = useContentOffset()
  const pinned = usePinnedAxes()
  const [content, setContent] = useState<HTMLDivElement | null>(null)
  const { selectTask, selectRange, selectedTaskIds } = useSelection()
  const { editingTaskId, commitEdit, stopEditing } = useTaskEditing()
  const { createTaskAtToday } = useTaskCreation()
  const hasBaseline = baselineStore !== undefined
  const columns = useMemo(() => {
    const baselineColumns = hasBaseline ? getBaselineColumns(properties) : []
    const available = new Set([...PLAN_COLUMNS, ...getPropertyColumns(properties), ...baselineColumns])
    return chosenColumns?.filter((it) => available.has(it))
  }, [chosenColumns, properties, hasBaseline])
  const propertyValues = usePropertyValues(properties)
  const baselinePropertyValues = useMemo(
    () => baselineStore && getAllPropertyValues(baselineStore, properties),
    [baselineStore, properties]
  )
  // Added with Enter in the last row, and removed again if the user cancels naming it
  const [addedTaskId, setAddedTaskId] = useState<TaskId | null>(null)
  const {
    activeTaskId,
    activeColumn,
    isEditingColumn,
    activateCell,
    stopEditingColumn,
    handleKeyDown,
    handleDoubleClick,
  } = useActiveCell(columns, properties, () => setAddedTaskId(createTaskAtToday()))
  const taskListCollapse = useTaskListCollapseContext()
  const collapsible = taskListCollapse?.collapsible === true
  // Kept here, because the sidebar is unmounted while the list is collapsed
  const [currentWidth, setCurrentWidth] = useState(width)
  const columnsWidth = getColumnsWidth(columns, dateFormat, properties)
  const showsRowNumbers = hasRowNumbers(columns)
  const [editorTaskId, setEditorTaskId] = useState<TaskId | null>(null)
  const editorTask = editable && editorTaskId !== null ? taskStore.get(editorTaskId) : undefined
  const [draggedId, setDraggedId] = useState<TaskId | null>(null)
  const [dropTarget, setDropTarget] = useState<{ taskId: TaskId; position: ListDropPosition } | null>(null)

  useEffect(() => setCurrentWidth(width), [width])

  useEffect(() => {
    if (filter) controller.setFilter(getFilterPredicate(filter, controller, taskStore))
  }, [controller, taskStore, filter])

  useScrollSync(content?.parentElement ?? null, { axes: SCROLL_AXES })

  const handleRowClick = useCallback(
    (taskId: TaskId, e: React.MouseEvent) => {
      // The first click may scroll the list, so the second one may be on another task
      if (e.detail > 1) return

      if (e.shiftKey) {
        selectRange(taskId)
      } else {
        selectTask(taskId, e.ctrlKey || e.metaKey)
      }
      activateCell(e)
      onTaskClick?.(taskId)

      const task = controller.visibleTasks.find((t) => t.id === taskId)
      if (!task) return

      const { bar } = task.layout
      const { x, width } = controller.viewport
      if (bar.x < x || bar.x + bar.width > x + width) {
        controller.scrollToTask(taskId)
      }
    },
    [selectTask, selectRange, activateCell, onTaskClick, controller]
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

      const type = taskStore.get(taskId)?.type
      if (!type) return

      const rect = e.currentTarget.getBoundingClientRect()
      setDropTarget({ taskId, position: getDropPosition(type, (e.clientY - rect.top) / rect.height) })
    },
    [draggedId, taskStore]
  )

  const handleDrop = useCallback(
    (targetId: TaskId, e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      e.stopPropagation()

      if (draggedId === null || draggedId === targetId) return
      if (taskStore.ancestors(targetId).includes(draggedId)) return

      const dropPosition = dropTarget?.taskId === targetId ? dropTarget.position : 'before'
      const position = getDroppedTaskPosition(taskStore, targetId, dropPosition)
      if (!position) return

      controller.moveTask(draggedId, position.parentId, position.afterId)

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
      setAddedTaskId(null)
    },
    [commitEdit]
  )

  const handleCancelEdit = useCallback(
    (taskId: TaskId) => {
      stopEditing()
      if (taskId !== addedTaskId) return

      const previousId = taskStore.getAt(taskStore.getIndex(taskId) - 1)
      controller.removeTask(taskId)
      if (previousId !== undefined) controller.selectTask(previousId)
      setAddedTaskId(null)
    },
    [stopEditing, addedTaskId, taskStore, controller]
  )

  const handleColumnChange = useCallback(
    (taskId: TaskId, column: TaskListColumn, value: string) => {
      if (column === 'predecessors') {
        controller.batch(() => {
          setPredecessors(controller, taskStore, taskId, value)
          schedule(taskId)
        })
        return
      }

      if (column === 'deadline') {
        controller.updateTask(taskId, { deadline: getNewDeadline(value, taskStore.get(taskId)?.deadline) })
        return
      }

      if (isPropertyColumn(column)) {
        const { property } = parsePropertyColumn(column, properties)
        const values = taskStore.get(taskId)?.properties
        controller.updateTask(taskId, { properties: setPropertyValue(values, property, value) })
        return
      }

      const dates = taskStore.getTaskDates(taskId)
      if (!dates) return

      controller.updateTask(taskId, getColumnUpdate(column, value, dates, controller.getCalendar()))
      if (column !== 'progress') schedule(taskId)
    },
    [controller, taskStore, schedule, properties]
  )

  const getColumnError = useCallback(
    (taskId: TaskId, column: TaskListColumn, value: string) =>
      column === 'predecessors' ? getPredecessorsError(controller, taskStore, taskId, value) : undefined,
    [controller, taskStore]
  )

  const focusList = useCallback(() => content?.focus({ preventScroll: true }), [content])

  // The name input is removed together with the focus, and the keyboard would stop controlling the list
  const wasEditingRef = useRef(false)
  useEffect(() => {
    if (editable && wasEditingRef.current && editingTaskId === null && document.activeElement === document.body) {
      focusList()
    }
    wasEditingRef.current = editingTaskId !== null
  }, [editable, editingTaskId, focusList])

  const handleEditorClose = () => {
    setEditorTaskId(null)
    focusList()
  }

  const handleWidthChange = (width: number) => {
    setCurrentWidth(width)
    onWidthChange?.(width)
  }

  const previousColumnsWidthRef = useRef(columnsWidth)
  useLayoutEffect(() => {
    const change = columnsWidth - previousColumnsWidthRef.current
    previousColumnsWidthRef.current = columnsWidth
    // The columns must not take the space of the names
    if (change !== 0 && currentWidth !== undefined) {
      handleWidthChange(Math.min(maxWidth ?? Infinity, currentWidth + change))
    }
  })

  if (collapsible && taskListCollapse.collapsed) return null

  const headerActions = (
    <>
      {filter && onFilterChange && (
        <FilterMenu
          filter={filter}
          categories={categories ?? NO_CATEGORIES}
          properties={properties}
          onChange={onFilterChange}
          groupBy={groupBy}
          onGroupByChange={onGroupByChange}
        />
      )}
      {onDateFormatChange && (
        <FormatMenu
          dateFormat={dateFormat}
          onChange={onDateFormatChange}
        />
      )}
      {onColumnsChange && (
        <ColumnsMenu
          columns={chosenColumns ?? []}
          properties={properties}
          hasBaseline={hasBaseline}
          onChange={onColumnsChange}
          onPropertiesChange={editable ? onPropertiesChange : undefined}
        />
      )}
      {collapsible && (
        <IconButton
          title="Collapse list"
          onClick={taskListCollapse.collapse}
        >
          {collapseIcon ?? <CollapseIcon />}
        </IconButton>
      )}
      {editable && <AddTaskMenu />}
    </>
  )

  // The chart may be shorter than the list because of its horizontal scrollbar. Both need
  // the same scroll range, otherwise they misalign at the bottom.
  const contentHeight = `calc(100% + ${Math.max(0, layout.totalHeight - controller.viewport.height)}px)`

  const renderTask = (row: ITaskComputed) => {
    const isActive = editable && row.id === activeTaskId
    const baselineDates = baselineStore?.getTaskDates(row.id)
    const rowProps: TaskListRowProps = {
      task: row.task,
      dates: row.dates,
      duration: controller.getCalendar().getDuration(row.dates),
      missesDeadline: row.missesDeadline,
      isLate: row.isLate,
      progress: row.progress,
      // It can change for all the rows at once, so they get it only when it's shown
      slack: columns?.includes('slack') ? row.slack : undefined,
      predecessors: showsRowNumbers ? getPredecessorsText(controller, taskStore, row.id) : undefined,
      baselineDates,
      delay: baselineDates && getDelay(row.dates, baselineDates, controller.getCalendar()),
      rowNumber: showsRowNumbers ? taskStore.getRowNumber(row.id) : undefined,
      columns,
      dateFormat,
      properties,
      propertyValues,
      baselinePropertyValues,
      category: categories?.find((it) => it.id === row.task.categoryId),
      level: row.level,
      y: row.layout.y - offsetY,
      isSelected: selectedTaskIds.has(row.id),
      isEditing: editingTaskId === row.id,
      isCollapsed: row.isCollapsed,
      matchesFilter: row.matchesFilter,
      hasChildren: row.children.length > 0,
      dropPosition: dropTarget?.taskId === row.id ? dropTarget.position : null,
      onClick: handleRowClick,
      onNavigate,
      onToggleCollapse: handleToggleCollapse,
      onCommitEdit: handleCommitEdit,
      onCancelEdit: handleCancelEdit,
      onEdit: editable ? setEditorTaskId : undefined,
      focusList,
      activeColumn: isActive ? activeColumn : null,
      isEditingColumn: isActive && isEditingColumn,
      onColumnChange: handleColumnChange,
      getColumnError,
      onColumnEditEnd: stopEditingColumn,
      draggable: chartEditable && !controller.isFiltered && editingTaskId !== row.id && !(isActive && isEditingColumn),
      onDragStart: handleDragStart,
      onDragOver: handleDragOver,
      onDrop: handleDrop,
      onDragEnd: handleDragEnd,
    }
    return <Fragment key={row.id}>{renderRow ? renderRow(rowProps) : <TaskListRow {...rowProps} />}</Fragment>
  }

  return (
    <Sidebar
      className={className}
      variant={variant}
      minWidth={minWidth ?? DEFAULT_MIN_WIDTH + columnsWidth}
      maxWidth={maxWidth ?? DEFAULT_MAX_WIDTH + columnsWidth}
      width={currentWidth ?? (columns && DEFAULT_WIDTH + columnsWidth)}
      onWidthChange={handleWidthChange}
    >
      <List
        header={
          <ListHeader
            title={
              controller.isFiltered && onFilterChange ? <FilterStatus onClear={() => onFilterChange({})} /> : title
            }
            actions={headerActions}
          >
            {columns?.map((column) => (
              <ListHeaderColumn
                key={column}
                width={getColumnWidth(column, dateFormat, properties)}
              >
                {getColumnConfig(column, properties).title}
              </ListHeaderColumn>
            ))}
          </ListHeader>
        }
        items={visibleTasks.length > 0 ? LIST_ITEMS : []}
        emptyPlaceholder={emptyPlaceholder}
        getItemId={(item) => item}
        renderItem={() => (
          <div
            ref={setContent}
            className={showsRowNumbers ? `${styles.rows} ${styles.withRowNumbers}` : styles.rows}
            style={{ height: contentHeight, marginLeft: showsRowNumbers ? ROW_NUMBERS_WIDTH : undefined }}
            tabIndex={editable ? 0 : undefined}
            onKeyDown={editable ? handleKeyDown : undefined}
            onDoubleClick={editable ? handleDoubleClick : undefined}
          >
            <div className={pinned.y ? styles.pinned : undefined}>{visibleTasks.map(renderTask)}</div>
          </div>
        )}
      />
      {editorTask && (
        <TaskEditor
          key={editorTask.id}
          task={editorTask}
          categories={categories}
          properties={properties}
          onClose={handleEditorClose}
        />
      )}
    </Sidebar>
  )
}
