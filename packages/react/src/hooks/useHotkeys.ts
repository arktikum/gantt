import type { KeyboardEvent } from 'react'

import { COMMANDS } from '@/commands/commands.ts'
import { getShortcut } from '@/commands/shortcuts.ts'
import { useGanttContext } from '@/context/index.ts'

import { isFormField } from './isFormField.ts'
import { useErrorToast } from './useErrorToast.ts'

/** Runs commands for the selection. Components that handle a key themselves prevent its default action. */
export function useHotkeys(): (e: KeyboardEvent) => void {
  const { controller, taskStore, editable } = useGanttContext()
  const withErrorToast = useErrorToast()

  return (e) => {
    if (!editable || e.defaultPrevented || isFormField(e.target)) return

    const shortcut = getShortcut(e)
    const context = { controller, taskStore, taskIds: [...controller.getSelectedTaskIds()] }

    for (const command of COMMANDS.filter((it) => it.shortcuts.includes(shortcut))) {
      e.preventDefault()
      if (command.isEnabled(context)) withErrorToast(() => command.run(context))
    }
  }
}
