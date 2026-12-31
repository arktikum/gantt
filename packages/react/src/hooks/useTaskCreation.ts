import type { ITaskInput, TaskId } from '@arktikum/gantt-core'

import { insertSummary } from '@arktikum/gantt-core'
import { useCallback, useRef } from 'react'

import { useGantt, useTaskStore } from './useGantt.ts'

export interface UseTaskCreationResult {
  createTaskAtPosition: (chartX: number, chartY: number) => TaskId
  createTaskAtToday: () => TaskId
  createMilestone: () => TaskId
  /** Moves the selected tasks into the new summary */
  createSummary: () => TaskId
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

  const getSelectedId = useCallback(
    (): TaskId | undefined => controller.getSelectedTaskIds().values().next().value,
    [controller]
  )

  const getStartDate = useCallback(() => {
    const selectedId = getSelectedId()
    const dates = selectedId !== undefined ? taskStore.getTaskDates(selectedId) : undefined
    return dates?.startDate ?? new Date()
  }, [taskStore, getSelectedId])

  const addAfterSelected = useCallback(
    (input: ITaskInput): TaskId => {
      const selectedId = getSelectedId()
      const task =
        selectedId !== undefined
          ? controller.addTaskAfter({ ...input, parentId: taskStore.get(selectedId)?.parentId }, selectedId)
          : controller.addTask(input)

      selectEditScroll(task.id)
      return task.id
    },
    [controller, taskStore, getSelectedId, selectEditScroll]
  )

  const createTaskAtToday = useCallback((): TaskId => {
    const timeline = controller.getTimeline()
    const startDate = getStartDate()
    const startPx = timeline.dateToPixel(startDate)
    const endDate = timeline.pixelToDate(startPx + controller.getTimelineConfig().pixelsPerUnit)

    return addAfterSelected({ name: generateName(), startDate, endDate })
  }, [controller, generateName, getStartDate, addAfterSelected])

  const createMilestone = useCallback(
    (): TaskId => addAfterSelected({ name: 'New Milestone', type: 'milestone', startDate: getStartDate() }),
    [getStartDate, addAfterSelected]
  )

  const createSummary = useCallback((): TaskId => {
    const summary = insertSummary(controller, taskStore, 'New Summary', [...controller.getSelectedTaskIds()])
    selectEditScroll(summary.id)
    return summary.id
  }, [controller, taskStore, selectEditScroll])

  return {
    createTaskAtPosition,
    createTaskAtToday,
    createMilestone,
    createSummary,
  }
}
