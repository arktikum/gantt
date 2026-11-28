import type { DependencyId, IDependencyPath, IPoint } from '@arktikum/evergantt-core'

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

function buildPathD(points: readonly IPoint[], offsetX: number, offsetY: number): string {
  if (points.length === 0) return ''

  const parts: string[] = []
  points.forEach((point, index) => {
    const x = point.x - offsetX
    const y = point.y - offsetY
    if (index === 0) {
      parts.push(`M ${x} ${y}`)
    } else {
      parts.push(`L ${x} ${y}`)
    }
  })

  return parts.join(' ')
}
