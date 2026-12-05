import type { DependencyId, IDependencyPath, IPoint } from '@arktikum/gantt-core'

import styles from './DependencyLine.module.css'

export interface DependencyLineProps {
  path: IDependencyPath
  offsetX: number
  offsetY: number
  isSelected?: boolean
  onClick?: (dependencyId: DependencyId, e: React.MouseEvent) => void
}

export function DependencyLine({ path, offsetX, offsetY, isSelected, onClick }: DependencyLineProps) {
  const pathD = buildPathD(path.points, offsetX, offsetY)
  const classNames = [styles.path]
  if (path.isCritical) classNames.push(styles.critical)
  if (isSelected) classNames.push(styles.selected)

  const markerEnd = isSelected
    ? 'url(#arrowhead-selected)'
    : path.isCritical
      ? 'url(#arrowhead-critical)'
      : 'url(#arrowhead)'

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onClick?.(path.dependencyId, e)
  }

  return (
    <g>
      {/* Invisible wider hit area for easier clicking */}
      <path
        className={styles.hitArea}
        d={pathD}
        onClick={handleClick}
      />
      {/* Visible path */}
      <path
        className={classNames.join(' ')}
        d={pathD}
        markerEnd={markerEnd}
      />
    </g>
  )
}

// Radius (in px) used to round the corners of the polyline. Note that
// CSS `border-radius` does not apply to SVG paths, so corners are rounded
// by generating quadratic Bézier curves between the path segments.
const CORNER_RADIUS = 6

function buildPathD(points: readonly IPoint[], offsetX: number, offsetY: number): string {
  if (points.length === 0) return ''

  const pts = points.map((point) => ({ x: point.x - offsetX, y: point.y - offsetY }))

  if (pts.length < 3) {
    return pts.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ')
  }

  const parts: string[] = [`M ${pts[0]!.x} ${pts[0]!.y}`]

  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1]!
    const curr = pts[i]!
    const next = pts[i + 1]!

    const inX = curr.x - prev.x
    const inY = curr.y - prev.y
    const outX = next.x - curr.x
    const outY = next.y - curr.y

    const inLength = Math.hypot(inX, inY)
    const outLength = Math.hypot(outX, outY)

    // Degenerate (zero-length) segment: keep the vertex as a plain corner.
    if (inLength === 0 || outLength === 0) {
      parts.push(`L ${curr.x} ${curr.y}`)
      continue
    }

    const radius = Math.min(CORNER_RADIUS, inLength / 2, outLength / 2)
    const startX = curr.x - (inX / inLength) * radius
    const startY = curr.y - (inY / inLength) * radius
    const endX = curr.x + (outX / outLength) * radius
    const endY = curr.y + (outY / outLength) * radius

    parts.push(`L ${startX} ${startY}`)
    parts.push(`Q ${curr.x} ${curr.y} ${endX} ${endY}`)
  }

  const last = pts[pts.length - 1]!
  parts.push(`L ${last.x} ${last.y}`)

  return parts.join(' ')
}
