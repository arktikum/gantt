import type { CSSProperties } from 'react'

import { MILESTONE_RADIUS, MILESTONE_SIZE } from '@arktikum/evergantt-core'

export const CONNECTOR_SIZE = 10
export const CONNECTOR_GAP = 4
export const CONNECTOR_OFFSET = CONNECTOR_SIZE / 2 + CONNECTOR_GAP

export const MILESTONE_CONNECTOR_OFFSET = MILESTONE_RADIUS + CONNECTOR_OFFSET
export const MILESTONE_DOT_OFFSET = MILESTONE_SIZE / 2 - MILESTONE_RADIUS - CONNECTOR_GAP - CONNECTOR_SIZE

export const CONNECTOR_CSS_VARS = {
  '--gantt-connector-size': `${CONNECTOR_SIZE}px`,
  '--gantt-connector-gap': `${CONNECTOR_GAP}px`,
} as CSSProperties
