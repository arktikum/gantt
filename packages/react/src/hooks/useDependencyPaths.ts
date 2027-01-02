import type { IDependencyPath } from '@arktikum/gantt-core'

import { useLayoutEffect, useReducer } from 'react'

import { useGantt } from './useGantt.ts'

export function useDependencyPaths(): readonly IDependencyPath[] {
  const controller = useGantt()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)

  // Before the effects of other components, because they may change the value
  useLayoutEffect(() => {
    const unsub = controller.on('visibleDependencies:changed', forceUpdate)
    return () => {
      unsub()
    }
  }, [controller])

  return controller.visibleDependencies
}
