import { useGantt } from '@/hooks/useGantt.ts'
import { useEffect, useReducer } from 'react'
import { ITaskComputed } from '@arktikum/evergantt-core'

export function useVisibleTasks(): ReadonlyArray<ITaskComputed> {
  const controller = useGantt()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)

  useEffect(() => {
    const unsub = controller.on('visibleTasks:changed', forceUpdate)
    return () => {
      unsub()
    }
  }, [controller])

  return controller.visibleTasks
}
