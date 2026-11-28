import type { DependencyId } from '@arktikum/evergantt-core'

import { useCallback, useEffect, useRef, useState } from 'react'

import { useGantt } from './useGantt.ts'

export interface UseDependencySelectionResult {
  selectedDependencyId: DependencyId | null
  selectDependency: (id: DependencyId) => void
  clearDependencySelection: () => void
}

export function useDependencySelection(): UseDependencySelectionResult {
  const controller = useGantt()
  const [selectedDependencyId, setSelectedDependencyId] = useState<DependencyId | null>(null)
  const selectedRef = useRef<DependencyId | null>(null)

  // Clear dependency selection when a task gets selected
  useEffect(() => {
    return controller.on('selection:changed', ({}) => {
      const selectedTaskIds = controller.getSelectedTaskIds()
      if (selectedTaskIds.size > 0 && selectedRef.current !== null) {
        selectedRef.current = null
        setSelectedDependencyId(null)
      }
    })
  }, [controller])

  // Clear dependency selection when the selected dependency is removed
  useEffect(() => {
    return controller.on('dependencies:removed', ({ dependencyIds }) => {
      if (selectedRef.current !== null && dependencyIds.includes(selectedRef.current)) {
        selectedRef.current = null
        setSelectedDependencyId(null)
      }
    })
  }, [controller])

  // Handle Backspace/Delete to remove selected dependency
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedRef.current === null) return
      if (e.key !== 'Backspace' && e.key !== 'Delete') return

      // Don't interfere with input elements
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return

      e.preventDefault()
      controller.removeDependency(selectedRef.current)
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [controller])

  const selectDependency = useCallback(
    (id: DependencyId) => {
      // Clear task selection when selecting a dependency
      controller.clearSelection()
      selectedRef.current = id
      setSelectedDependencyId(id)
    },
    [controller]
  )

  const clearDependencySelection = useCallback(() => {
    if (selectedRef.current === null) return
    selectedRef.current = null
    setSelectedDependencyId(null)
  }, [])

  return {
    selectedDependencyId,
    selectDependency,
    clearDependencySelection,
  }
}
