import type { DependencyId } from '@arktikum/gantt-core'

import { useCallback, useEffect, useReducer } from 'react'

import { useGantt } from './useGantt.ts'

export interface UseDependencySelectionResult {
  selectedDependencyId: DependencyId | null
  selectDependency: (id: DependencyId) => void
  clearDependencySelection: () => void
}

export function useDependencySelection(): UseDependencySelectionResult {
  const controller = useGantt()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)

  useEffect(() => {
    return controller.on('dependencySelection:changed', forceUpdate)
  }, [controller])

  const selectDependency = useCallback(
    (id: DependencyId) => {
      controller.selectDependency(id)
    },
    [controller]
  )

  const clearDependencySelection = useCallback(() => {
    controller.clearDependencySelection()
  }, [controller])

  return {
    selectedDependencyId: controller.getSelectedDependencyId(),
    selectDependency,
    clearDependencySelection,
  }
}
