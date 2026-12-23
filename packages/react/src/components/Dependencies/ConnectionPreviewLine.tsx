import type { IPoint } from '@arktikum/gantt-core'

import { buildPathD } from './buildPathD.ts'
import styles from './ConnectionPreviewLine.module.css'

export interface ConnectionPreviewLineProps {
  points: readonly IPoint[]
  offsetX: number
  offsetY: number
}

export function ConnectionPreviewLine({ points, offsetX, offsetY }: ConnectionPreviewLineProps) {
  const pathD = buildPathD(points, offsetX, offsetY)

  return (
    <g>
      <path
        className={styles.outline}
        d={pathD}
      />
      <path
        className={styles.previewLine}
        d={pathD}
        markerEnd="url(#arrowhead-preview)"
      />
    </g>
  )
}
