import type { TaskId } from '@arktikum/gantt-core'

import { useEffect, useState } from 'react'

export interface UseTaskIslandResult {
  isIslandOpen: boolean
  openIsland: (taskId: TaskId) => void
}

/**
 * Tracks whether the island was explicitly opened for the selected task.
 * Closes on Escape or once the selection moves elsewhere.
 */
export function useTaskIsland(selectedTaskId: TaskId | null): UseTaskIslandResult {
  const [islandTaskId, setIslandTaskId] = useState<TaskId | null>(null)
  const isIslandOpen = islandTaskId !== null && islandTaskId === selectedTaskId

  useEffect(() => {
    setIslandTaskId((current) => (current === selectedTaskId ? current : null))
  }, [selectedTaskId])

  useEffect(() => {
    if (!isIslandOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIslandTaskId(null)
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isIslandOpen])

  return { isIslandOpen, openIsland: setIslandTaskId }
}
