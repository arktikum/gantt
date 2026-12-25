import type { GanttController, IBoundHistory } from '@arktikum/gantt-core'

import { bindHistory } from '@arktikum/gantt-core'
import { useCallback, useEffect, useRef } from 'react'

export interface UseHistoryResult {
  undo: () => void
  redo: () => void
  reset: () => void
}

export function useHistory(controller: GanttController): UseHistoryResult {
  const historyRef = useRef<IBoundHistory | null>(null)

  const undo = useCallback(() => {
    historyRef.current?.back()
  }, [])

  const redo = useCallback(() => {
    historyRef.current?.forward()
  }, [])

  const reset = useCallback(() => {
    historyRef.current?.dispose()
    historyRef.current = bindHistory(controller)
  }, [controller])

  useEffect(() => {
    reset()
    return () => {
      historyRef.current?.dispose()
      historyRef.current = null
    }
  }, [reset])

  return { undo, redo, reset }
}
