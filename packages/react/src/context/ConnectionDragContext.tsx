import type { DependencyType, TaskId } from '@arktikum/evergantt-core'
import type { ReactNode } from 'react'

import { createContext, useContext, useMemo } from 'react'

import type { ConnectionDragState, ConnectionSide, UseConnectionDragResult } from '@/hooks/useConnectionDrag.ts'

import { useConnectionDrag } from '@/hooks/useConnectionDrag.ts'

export type { ConnectionDragState, ConnectionSide }

const ConnectionDragCtx = createContext<UseConnectionDragResult | null>(null)

export interface ConnectionDragProviderProps {
  children: ReactNode
  onConnectionCreated?: (predecessorId: TaskId, successorId: TaskId, type: DependencyType) => void
}

export function ConnectionDragProvider({ children, onConnectionCreated }: ConnectionDragProviderProps) {
  const result = useConnectionDrag(onConnectionCreated)
  const value = useMemo(
    () => result,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [result.isConnectionDragging, result.connectionDragState, result.startConnectionDrag, result.setConnectionTarget],
  )
  return <ConnectionDragCtx.Provider value={value}>{children}</ConnectionDragCtx.Provider>
}

export function useConnectionDragContext(): UseConnectionDragResult | null {
  return useContext(ConnectionDragCtx)
}
