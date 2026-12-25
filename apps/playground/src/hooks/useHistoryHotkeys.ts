import { useEffect } from 'react'

import type { UseHistoryResult } from './useHistory.ts'

const TEXT_FIELD_SELECTOR = 'input:not([type="range"], [type="checkbox"]), textarea, [contenteditable="true"]'

export function useHistoryHotkeys({ undo, redo }: Pick<UseHistoryResult, 'undo' | 'redo'>): void {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z') return
      // Text fields have their own undo
      if (e.target instanceof Element && e.target.matches(TEXT_FIELD_SELECTOR)) return

      e.preventDefault()
      if (e.shiftKey) {
        redo()
      } else {
        undo()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [undo, redo])
}
