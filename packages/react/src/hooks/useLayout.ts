import type { IVirtualizedResult } from '@arktikum/gantt-core'

import { useEffect, useReducer } from 'react'

import { useGantt } from './useGantt.ts'

/**
 * Subscribe to layout/virtualization changes and get the current IVirtualizedResult
 */
export function useLayout(): IVirtualizedResult {
  const controller = useGantt()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)

  useEffect(() => {
    const unsub1 = controller.on('viewport:changed', forceUpdate)
    const unsub2 = controller.on('collapse:changed', forceUpdate)
    const unsub3 = controller.on('tasks:added', forceUpdate)
    const unsub4 = controller.on('tasks:removed', forceUpdate)
    const unsub5 = controller.on('tasks:updated', forceUpdate)
    const unsub6 = controller.on('timeline:changed', forceUpdate)
    const unsub7 = controller.on('tasks:moved', forceUpdate)
    return () => {
      unsub1()
      unsub2()
      unsub3()
      unsub4()
      unsub5()
      unsub6()
      unsub7()
    }
  }, [controller])

  return controller.getLayout()
}
