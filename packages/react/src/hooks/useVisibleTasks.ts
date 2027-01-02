import { useGantt } from '@/hooks/useGantt.ts'
import { useLayoutEffect, useReducer } from 'react'
import { ITaskComputed } from '@arktikum/gantt-core'

export function useVisibleTasks(): ReadonlyArray<ITaskComputed> {
  const controller = useGantt()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)

  // Before the effects of other components, because they may change the value
  useLayoutEffect(() => {
    const unsub = controller.on('visibleTasks:changed', forceUpdate)
    return () => {
      unsub()
    }
  }, [controller])

  return controller.visibleTasks
}
