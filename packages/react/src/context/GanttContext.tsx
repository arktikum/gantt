import type { GanttController } from '@arktikum/gantt-core'
import type { ReactNode, RefObject } from 'react'

import { TaskStore } from '@arktikum/gantt-core'
import { createContext, useContext, useMemo, useRef } from 'react'

import type { GanttComponents } from '@/types/components.ts'

export interface GanttContextValue {
  controller: GanttController
  taskStore: TaskStore
  containerRef: RefObject<HTMLDivElement>
  components?: GanttComponents
}

const GanttContext = createContext<GanttContextValue | null>(null)

export interface GanttProviderProps {
  controller: GanttController
  taskStore: TaskStore
  components?: GanttComponents
  children: ReactNode
}

export function GanttProvider({ controller, taskStore, components, children }: GanttProviderProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  const value = useMemo(
    () => ({ controller, taskStore, containerRef, components }),
    [controller, taskStore, components]
  )

  return <GanttContext.Provider value={value}>{children}</GanttContext.Provider>
}

export function useGanttContext(): GanttContextValue {
  const context = useContext(GanttContext)
  if (!context) {
    throw new Error('useGanttContext must be used within a GanttProvider')
  }
  return context
}
