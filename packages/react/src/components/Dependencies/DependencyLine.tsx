import type { DependencyId, IDependencyPath } from '@arktikum/gantt-core'

import { buildPathD } from './buildPathD.ts'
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
      <path
        className={styles.hitArea}
        d={pathD}
        onClick={handleClick}
      />
      <path
        className={classNames.join(' ')}
        d={pathD}
        markerEnd={markerEnd}
      />
    </g>
  )
}
