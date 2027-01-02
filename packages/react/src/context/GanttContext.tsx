import type { GanttController } from '@arktikum/gantt-core'
import type { ReactNode, RefObject } from 'react'

import { ToastProvider } from '@arktikum/components-react'
import { TaskStore } from '@arktikum/gantt-core'
import { createContext, useContext, useMemo, useRef } from 'react'

import type { GanttComponents } from '@/types/components.ts'

export interface GanttContextValue {
  controller: GanttController
  taskStore: TaskStore
  /** Also menus, shortcuts and editing in the task list */
  editable: boolean
  /** Changes on the chart, and dragging of rows in the task list */
  chartEditable: boolean
  autoScheduling: boolean
  containerRef: RefObject<HTMLDivElement>
  components?: GanttComponents
}

const GanttContext = createContext<GanttContextValue | null>(null)

export interface GanttProviderProps {
  controller: GanttController
  taskStore: TaskStore
  editable?: boolean | 'chart'
  autoScheduling?: boolean
  components?: GanttComponents
  children: ReactNode
}

export function GanttProvider({
  controller,
  taskStore,
  editable = 'chart',
  autoScheduling = false,
  components,
  children,
}: GanttProviderProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  const value = useMemo(
    () => ({
      controller,
      taskStore,
      editable: editable === true,
      chartEditable: editable !== false,
      autoScheduling,
      containerRef,
      components,
    }),
    [controller, taskStore, editable, autoScheduling, components]
  )

  return (
    <GanttContext.Provider value={value}>
      <ToastProvider>{children}</ToastProvider>
    </GanttContext.Provider>
  )
}

export function useGanttContext(): GanttContextValue {
  const context = useContext(GanttContext)
  if (!context) {
    throw new Error('useGanttContext must be used within a GanttProvider')
  }
  return context
}
