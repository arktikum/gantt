import type { IPoint, ITaskComputed } from '@arktikum/gantt-core'
import type { CSSProperties } from 'react'

import { MILESTONE_RADIUS, MILESTONE_SIZE } from '@arktikum/gantt-core'

import type { ConnectionSide } from '@/hooks/useConnectionDrag.ts'

export const CONNECTOR_SIZE = 10
export const CONNECTOR_GAP = 4
export const MILESTONE_DOT_OFFSET = MILESTONE_SIZE / 2 - MILESTONE_RADIUS - CONNECTOR_GAP - CONNECTOR_SIZE

export const CONNECTOR_CSS_VARS = {
  '--gantt-connector-size': `${CONNECTOR_SIZE}px`,
  '--gantt-connector-gap': `${CONNECTOR_GAP}px`,
} as CSSProperties

export function getConnectionPoint({ task, layout: { bar } }: ITaskComputed, side: ConnectionSide): IPoint {
  const y = bar.y + bar.height / 2
  if (task.type === 'milestone') {
    return { x: side === 'end' ? bar.x + MILESTONE_RADIUS : bar.x - MILESTONE_RADIUS, y }
  }
  return { x: side === 'end' ? bar.x + bar.width : bar.x, y }
}
