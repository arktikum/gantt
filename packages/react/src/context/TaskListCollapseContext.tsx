import type { ReactNode } from 'react'

import { createContext, useContext, useMemo } from 'react'

import type { UseTaskListCollapseResult } from '@/hooks/useTaskListCollapse.ts'

import { useTaskListCollapse } from '@/hooks/useTaskListCollapse.ts'

export interface TaskListCollapseContextValue extends UseTaskListCollapseResult {
  collapsible: boolean
}

const TaskListCollapseCtx = createContext<TaskListCollapseContextValue | null>(null)

export interface TaskListCollapseProviderProps {
  collapsible?: boolean
  defaultCollapsed?: boolean
  children: ReactNode
}

export function TaskListCollapseProvider({
  collapsible = true,
  defaultCollapsed = false,
  children,
}: TaskListCollapseProviderProps) {
  const state = useTaskListCollapse({ defaultCollapsed })
  const value = useMemo<TaskListCollapseContextValue>(
    () => ({ ...state, collapsible }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.collapsed, state.toggle, state.expand, state.collapse, state.setCollapsed, collapsible]
  )
  return <TaskListCollapseCtx.Provider value={value}>{children}</TaskListCollapseCtx.Provider>
}

export function useTaskListCollapseContext(): TaskListCollapseContextValue | null {
  return useContext(TaskListCollapseCtx)
}
