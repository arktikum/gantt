import { useCallback, useState } from 'react'

export interface UseTaskListCollapseOptions {
  defaultCollapsed?: boolean
}

export interface UseTaskListCollapseResult {
  collapsed: boolean
  toggle: () => void
  expand: () => void
  collapse: () => void
  setCollapsed: (collapsed: boolean) => void
}

/**
 * Reusable state handling for the collapsible task list sidebar.
 */
export function useTaskListCollapse(options: UseTaskListCollapseOptions = {}): UseTaskListCollapseResult {
  const [collapsed, setCollapsed] = useState(options.defaultCollapsed ?? false)

  const toggle = useCallback(() => setCollapsed((prev) => !prev), [])
  const expand = useCallback(() => setCollapsed(false), [])
  const collapse = useCallback(() => setCollapsed(true), [])
  const set = useCallback((value: boolean) => setCollapsed(value), [])

  return { collapsed, toggle, expand, collapse, setCollapsed: set }
}
