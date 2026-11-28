import styles from './ConnectionPreviewLine.module.css'

export interface ConnectionPreviewLineProps {
  x1: number
  y1: number
  x2: number
  y2: number
}

export function ConnectionPreviewLine({ x1, y1, x2, y2 }: ConnectionPreviewLineProps) {
  return (
    <line
      className={styles.previewLine}
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      markerEnd="url(#arrowhead-preview)"
    />
  )
}
