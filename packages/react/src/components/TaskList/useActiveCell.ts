import type { ITaskProperty, TaskId } from '@arktikum/gantt-core'
import type { KeyboardEvent, MouseEvent } from 'react'

import { useCallback, useState } from 'react'

import { isFormField } from '@/hooks/isFormField.ts'
import { useGantt, useTaskStore } from '@/hooks/useGantt.ts'

import type { TaskListColumn } from './columns.ts'

import { isColumnEditable } from './columnValues.ts'

/** `null` is the name */
type Cell = TaskListColumn | null

export interface UseActiveCellResult {
  activeTaskId: TaskId | undefined
  activeColumn: Cell
  isEditingColumn: boolean
  activateCell: (e: MouseEvent) => void
  stopEditingColumn: () => void
  handleKeyDown: (e: KeyboardEvent<HTMLElement>) => void
  handleDoubleClick: (e: MouseEvent<HTMLElement>) => void
}

/** The active cell is in the row selected last, and gets the keys while the list itself has the focus */
export function useActiveCell(
  columns: readonly TaskListColumn[] = [],
  properties: readonly ITaskProperty[],
  addTaskAfterSelected: () => void
): UseActiveCellResult {
  const controller = useGantt()
  const taskStore = useTaskStore()
  const [column, setColumn] = useState<Cell>(null)
  const [isEditingColumn, setIsEditingColumn] = useState(false)

  const activeTaskId = [...controller.getSelectedTaskIds()].at(-1)
  const activeColumn = column !== null && columns.includes(column) ? column : null
  const cells: readonly Cell[] = [null, ...columns]

  const isEditable = (cell: Cell) => {
    const task = activeTaskId !== undefined ? taskStore.get(activeTaskId) : undefined
    return task !== undefined && (cell === null || isColumnEditable(task.type, cell, properties))
  }

  const startEditing = (cell: Cell) => {
    if (activeTaskId === undefined || !isEditable(cell)) return

    setColumn(cell)
    if (cell === null) {
      controller.startEditing(activeTaskId)
    } else {
      setIsEditingColumn(true)
    }
  }

  const moveToRow = (offset: number) => {
    const index = activeTaskId !== undefined ? taskStore.getIndex(activeTaskId) + offset : 0
    const taskId = taskStore.getAt(index)
    if (taskId === undefined) return

    controller.selectTask(taskId)
    controller.scrollToTask(taskId)
  }

  const moveToNextOrNewTask = (taskId: TaskId) => {
    if (taskStore.getAt(taskStore.getIndex(taskId) + 1) !== undefined) {
      // The name stays active after renaming, so that a task can be added below it
      if (isEditingColumn) moveToRow(1)
      return
    }

    setColumn(null)
    controller.selectTask(taskId)
    addTaskAfterSelected()
  }

  const moveToColumn = (offset: number) => {
    const cell = cells[cells.indexOf(activeColumn) + offset]
    if (cell !== undefined) setColumn(cell)
  }

  const handleCellKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return

    switch (e.key) {
      case 'ArrowUp':
        moveToRow(-1)
        break
      case 'ArrowDown':
        moveToRow(1)
        break
      case 'ArrowLeft':
        moveToColumn(-1)
        break
      case 'ArrowRight':
        moveToColumn(1)
        break
      case 'Enter':
      case 'F2':
        startEditing(activeColumn)
        break
      case 'Backspace':
      case 'Delete':
        // Removes the task when its name is active, which is surprising for the other cells
        if (activeColumn === null) return
        break
      default:
        return
    }
    e.preventDefault()
  }

  const handleInputKey = (e: KeyboardEvent<HTMLElement>) => {
    const list = e.currentTarget

    if (e.key === 'Tab') {
      const cell = isEditingColumn ? activeColumn : null
      const editableCells = cells.filter(isEditable)
      const next = editableCells[editableCells.indexOf(cell) + (e.shiftKey ? -1 : 1)]
      e.preventDefault()
      // The input saves its value on blur
      list.focus({ preventScroll: true })
      if (next !== undefined) startEditing(next)
    } else if (e.key === 'Enter' || e.key === 'Escape') {
      if (isEditingColumn) list.focus({ preventScroll: true })
      if (e.key === 'Enter' && activeTaskId !== undefined) moveToNextOrNewTask(activeTaskId)
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.target === e.currentTarget) {
      handleCellKey(e)
    } else if (isFormField(e.target)) {
      handleInputKey(e)
    }
  }

  const handleDoubleClick = (e: MouseEvent<HTMLElement>) => {
    const isRow = e.target !== e.currentTarget && !isFormField(e.target)
    if (isRow && !(e.target as Element).closest('button')) startEditing(activeColumn)
  }

  const activateCell = useCallback((e: MouseEvent) => {
    const cell = (e.target as Element).closest<HTMLElement>('[data-column]')
    setColumn((cell?.dataset.column as TaskListColumn | undefined) ?? null)
  }, [])

  const stopEditingColumn = useCallback(() => setIsEditingColumn(false), [])

  return {
    activeTaskId,
    activeColumn,
    isEditingColumn,
    activateCell,
    stopEditingColumn,
    handleKeyDown,
    handleDoubleClick,
  }
}
