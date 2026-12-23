import type { DependencyType, IPoint } from '@/types/index.ts'

const CORNER_OFFSET = 14

/**
 * Orthogonal route between the predecessor and successor edges joined by a dependency.
 */
export function routeDependency(type: DependencyType, start: IPoint, end: IPoint, rowHeight: number): readonly IPoint[] {
  const { x: startX, y: predY } = start
  const { x: endX, y: succY } = end

  const differentRows = Math.abs(succY - predY) > rowHeight / 2
  const goingDown = succY > predY
  const verticalOffset = differentRows ? Math.abs(succY - predY) / 2 : rowHeight / 2
  const routeY = goingDown ? predY + verticalOffset : predY - verticalOffset

  const points: IPoint[] = [{ x: startX, y: predY }]

  switch (type) {
    case 'FS': {
      // Exit RIGHT from pred, enter LEFT on succ (arrow points right)
      const hasGap = endX > startX + CORNER_OFFSET * 2
      if (hasGap) {
        if (differentRows) {
          const midX = startX + (endX - startX) / 2
          points.push({ x: midX, y: predY })
          points.push({ x: midX, y: succY })
        }
      } else {
        // Overlap: go right first, then route around to approach from left.
        // Keep the final run long enough that the arrowhead does not overlap
        // the corner where the line turns into the successor.
        const rightX = Math.max(startX, endX) + CORNER_OFFSET
        points.push({ x: rightX, y: predY })
        points.push({ x: rightX, y: routeY })
        points.push({ x: endX - CORNER_OFFSET, y: routeY })
        points.push({ x: endX - CORNER_OFFSET, y: succY })
      }
      break
    }
    case 'SS': {
      // Exit LEFT from pred, enter LEFT on succ (arrow points right)
      const leftX = Math.min(startX, endX) - CORNER_OFFSET
      if (differentRows) {
        points.push({ x: leftX, y: predY })
        points.push({ x: leftX, y: succY })
      } else {
        points.push({ x: leftX, y: predY })
        points.push({ x: leftX, y: routeY })
        points.push({ x: endX - CORNER_OFFSET, y: routeY })
        points.push({ x: endX - CORNER_OFFSET, y: succY })
      }
      break
    }
    case 'FF': {
      // Exit RIGHT from pred, enter RIGHT on succ (arrow points left)
      const rightX = Math.max(startX, endX) + CORNER_OFFSET
      if (differentRows) {
        points.push({ x: rightX, y: predY })
        points.push({ x: rightX, y: succY })
      } else {
        points.push({ x: rightX, y: predY })
        points.push({ x: rightX, y: routeY })
        points.push({ x: endX + CORNER_OFFSET, y: routeY })
        points.push({ x: endX + CORNER_OFFSET, y: succY })
      }
      break
    }
    case 'SF': {
      // Exit LEFT from pred, enter RIGHT on succ (arrow points left)
      // Go LEFT first, then route AROUND (not through) successor to approach from right
      const leftX = startX - CORNER_OFFSET
      const rightX = endX + CORNER_OFFSET
      // Always route above or below, never horizontally through the task row
      points.push({ x: leftX, y: predY })
      points.push({ x: leftX, y: routeY })
      points.push({ x: rightX, y: routeY })
      points.push({ x: rightX, y: succY })
      break
    }
  }

  points.push({ x: endX, y: succY })

  return points
}
