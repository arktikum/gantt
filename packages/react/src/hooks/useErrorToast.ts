import { useToast } from '@arktikum/components-react'
import { GanttError } from '@arktikum/gantt-core'
import { useCallback } from 'react'

/** Returns a function that runs another one, and shows a toast if the tasks don't allow the change */
export function useErrorToast(): <T>(run: () => T) => T | undefined {
  const showToast = useToast()

  return useCallback(
    (run) => {
      try {
        return run()
      } catch (error) {
        if (!(error instanceof GanttError)) throw error
        showToast(error.message, { variant: 'error' })
      }
    },
    [showToast]
  )
}
