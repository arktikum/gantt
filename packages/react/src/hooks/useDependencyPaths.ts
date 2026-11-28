import type { IDependencyPath } from '@arktikum/evergantt-core'

import { useEffect, useReducer } from 'react'

import { useGantt } from './useGantt.ts'

export function useDependencyPaths(): readonly IDependencyPath[] {
  const controller = useGantt()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)

  useEffect(() => {
    const unsub = controller.on('visibleDependencies:changed', forceUpdate)
    return () => {
      unsub()
    }
  }, [controller])

  return controller.visibleDependencies
}
