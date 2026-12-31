import type { TaskId } from '@arktikum/gantt-core'

import { indentTasks, outdentTasks } from '@arktikum/gantt-core'
import { useCallback, useEffect } from 'react'

import { isTextField } from './isTextField.ts'
import { useGantt, useTaskStore } from './useGantt.ts'

export interface UseOutlineOptions {
  /** Alt+Shift+Right and Alt+Shift+Left for the selected tasks */
  hotkeys: boolean
}

export interface UseOutlineResult {
  /** Moves all the selected tasks if the given one is selected */
  indent: (taskId: TaskId) => void
  outdent: (taskId: TaskId) => void
}

export function useOutline({ hotkeys }: UseOutlineOptions): UseOutlineResult {
  const controller = useGantt()
  const taskStore = useTaskStore()

  // TODO: show a notification when `indentTasks` throws because of linked tasks

  useEffect(() => {
    if (!hotkeys) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey || isTextField(e.target)) return
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return

      e.preventDefault()
      const moveTasks = e.key === 'ArrowRight' ? indentTasks : outdentTasks
      moveTasks(controller, taskStore, [...controller.getSelectedTaskIds()])
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [hotkeys, controller, taskStore])

  const getAffectedTasks = useCallback(
    (taskId: TaskId) => {
      const selected = controller.getSelectedTaskIds()
      return selected.has(taskId) ? [...selected] : [taskId]
    },
    [controller]
  )

  const indent = useCallback(
    (taskId: TaskId) => {
      indentTasks(controller, taskStore, getAffectedTasks(taskId))
    },
    [controller, taskStore, getAffectedTasks]
  )

  const outdent = useCallback(
    (taskId: TaskId) => {
      outdentTasks(controller, taskStore, getAffectedTasks(taskId))
    },
    [controller, taskStore, getAffectedTasks]
  )

  return { indent, outdent }
}
