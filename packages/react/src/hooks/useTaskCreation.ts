import type { TaskId } from '@arktikum/gantt-core'

import { useCallback, useRef } from 'react'

import { useGantt, useTaskStore } from './useGantt.ts'

export interface UseTaskCreationResult {
  createTaskAtPosition: (chartX: number, chartY: number) => TaskId
  createTaskAtToday: () => TaskId
}

export function useTaskCreation(): UseTaskCreationResult {
  const controller = useGantt()
  const taskStore = useTaskStore()
  const counterRef = useRef(0)

  const generateName = useCallback(() => {
    counterRef.current++
    if (counterRef.current === 1) return 'New Task'
    return `New Task ${counterRef.current}`
  }, [])

  const selectEditScroll = useCallback(
    (taskId: TaskId) => {
      controller.clearSelection()
      controller.selectTask(taskId)
      controller.startEditing(taskId)
      controller.extendTimelineToTask(taskId)
      controller.scrollToTask(taskId)
    },
    [controller]
  )

  const createTaskAtPosition = useCallback(
    (chartX: number, chartY: number): TaskId => {
      const timeline = controller.getTimeline()
      const config = controller.getTimelineConfig()

      const startDate = timeline.pixelToDate(chartX)
      const endDate = timeline.pixelToDate(chartX + config.pixelsPerUnit)

      const rowIndex = Math.floor(chartY / controller.getRowHeight())
      const taskAtRow = controller.getTaskAtRow(rowIndex)

      const input = {
        name: generateName(),
        startDate,
        endDate,
        parentId: taskAtRow?.parentId ?? undefined,
      }

      const task = taskAtRow ? controller.addTaskAfter(input, taskAtRow.id) : controller.addTask(input)

      selectEditScroll(task.id)
      return task.id
    },
    [controller, generateName, selectEditScroll]
  )

  const createTaskAtToday = useCallback((): TaskId => {
    const timeline = controller.getTimeline()
    const config = controller.getTimelineConfig()

    const selected = controller.getSelectedTaskIds()
    const lastSelectedId = selected.size > 0 ? selected.values().next().value! : null

    const selectedTask = lastSelectedId ? taskStore.get(lastSelectedId) : null
    const selectedTaskDates = lastSelectedId ? taskStore.getTaskDates(lastSelectedId) : null

    const startDate = selectedTaskDates ? selectedTaskDates.startDate : new Date()
    const startPx = timeline.dateToPixel(startDate)
    const endDate = timeline.pixelToDate(startPx + config.pixelsPerUnit)

    const input = {
      name: generateName(),
      startDate,
      endDate,
      parentId: selectedTask?.parentId ?? undefined,
    }

    const task = lastSelectedId ? controller.addTaskAfter(input, lastSelectedId) : controller.addTask(input)

    selectEditScroll(task.id)
    return task.id
  }, [controller, generateName, selectEditScroll])

  return {
    createTaskAtPosition,
    createTaskAtToday,
  }
}
