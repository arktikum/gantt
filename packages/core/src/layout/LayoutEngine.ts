/**
 * LayoutEngine - Single responsibility: Row position and task bar computation
 *
 * Calculates the visual layout for tasks including row assignment,
 * bar positioning, and label placement.
 */

import type { TimelineCalculator } from '@/calculations/TimelineCalculator.ts'

import {
  DEFAULT_VIRTUALIZATION_CONFIG,
  IBarLayout,
  IDependency,
  IDependencyPath,
  ILabelLayout,
  IPoint,
  ITaskLayout,
  IVirtualizationConfig,
  MILESTONE_RADIUS,
  Task,
} from '@/types/index.ts'
import { TaskStore } from '@/core'
import { ITimeRange } from '@/types/time.ts'

const MIN_BAR_WIDTH = 4

const MIN_BAR_WIDTH_FOR_INSIDE_LABEL = 60

const LABEL_PADDING = 8

const BAR_VERTICAL_PADDING = 6

export class LayoutEngine {
  private config: IVirtualizationConfig

  constructor(
    private timeline: TimelineCalculator,
    config: Partial<IVirtualizationConfig> = {}
  ) {
    this.config = { ...DEFAULT_VIRTUALIZATION_CONFIG, ...config }
  }

  computeTaskLayout(task: Task, rowIndex: number, dates: ITimeRange): ITaskLayout {
    const { rowHeight } = this.config
    const barHeight = rowHeight - BAR_VERTICAL_PADDING * 2
    const y = rowIndex * rowHeight

    const barX = this.timeline.dateToPixel(dates.startDate)
    const barWidth = Math.max(this.timeline.dateToPixel(dates.endDate) - barX, MIN_BAR_WIDTH)

    const progress = task.type == 'task' ? task.progress : 0
    const progressWidth = barWidth * (progress / 100)

    const bar: IBarLayout = {
      x: barX,
      y: y + BAR_VERTICAL_PADDING,
      width: barWidth,
      height: barHeight,
      progressWidth,
    }

    const label = this.computeLabelLayout(task.name, bar)

    return {
      taskId: task.id,
      bar,
      label,
      y
    }
  }

  private computeLabelLayout(name: string, bar: IBarLayout): ILabelLayout {
    const estimatedTextWidth = name.length * 7 // Rough estimate

    if (bar.width >= MIN_BAR_WIDTH_FOR_INSIDE_LABEL && bar.width > estimatedTextWidth * 0.6 + LABEL_PADDING * 2) {
      return {
        x: bar.x + LABEL_PADDING,
        y: bar.y + bar.height / 2,
        maxWidth: bar.width - LABEL_PADDING * 2,
        position: 'inside',
      }
    }

    return {
      x: bar.x + bar.width + LABEL_PADDING,
      y: bar.y + bar.height / 2,
      maxWidth: 200, // Max label width when outside
      position: 'outside-right',
    }
  }

  computeDependencyPath(store: TaskStore, dependency: IDependency, isCritical: boolean): IDependencyPath {
    const { predecessorId, successorId, type } = dependency
    const { rowHeight } = this.config
    const points: IPoint[] = []

    const predecessorDates = store.getTaskDates(predecessorId)!
    const successorDates = store.getTaskDates(successorId)!

    const predecessorRowIndex = store.getIndex(predecessorId)
    const successorRowIndex = store.getIndex(successorId)

    const predMilestone = store.get(predecessorId)?.type === 'milestone'
    const succMilestone = store.get(successorId)?.type === 'milestone'

    const predBarX = this.timeline.dateToPixel(predecessorDates.startDate) - (predMilestone ? MILESTONE_RADIUS : 0)
    const predBarEndX = this.timeline.dateToPixel(predecessorDates.endDate) + (predMilestone ? MILESTONE_RADIUS : 0)
    const predY = predecessorRowIndex * rowHeight + rowHeight / 2

    const succBarX = this.timeline.dateToPixel(successorDates.startDate) - (succMilestone ? MILESTONE_RADIUS : 0)
    const succBarEndX = this.timeline.dateToPixel(successorDates.endDate) + (succMilestone ? MILESTONE_RADIUS : 0)
    const succY = successorRowIndex * rowHeight + rowHeight / 2

    let startX: number
    let endX: number

    switch (type) {
      case 'FS': // Finish-to-Start
        startX = predBarEndX
        endX = succBarX
        break
      case 'SS': // Start-to-Start
        startX = predBarX
        endX = succBarX
        break
      case 'FF': // Finish-to-Finish
        startX = predBarEndX
        endX = succBarEndX
        break
      case 'SF': // Start-to-Finish
        startX = predBarX
        endX = succBarEndX
        break
      default:
        startX = predBarEndX
        endX = succBarX
    }

    const cornerOffset = 20
    const differentRows = Math.abs(succY - predY) > rowHeight / 2
    const goingDown = succY > predY
    const verticalOffset = differentRows ? Math.abs(succY - predY) / 2 : rowHeight / 2
    const routeY = goingDown ? predY + verticalOffset : predY - verticalOffset

    points.push({ x: startX, y: predY })

    switch (type) {
      case 'FS': {
        // Exit RIGHT from pred, enter LEFT on succ (arrow points right)
        const hasGap = endX > startX + cornerOffset * 2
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
          const rightX = Math.max(startX, endX) + cornerOffset
          points.push({ x: rightX, y: predY })
          points.push({ x: rightX, y: routeY })
          points.push({ x: endX - cornerOffset, y: routeY })
          points.push({ x: endX - cornerOffset, y: succY })
        }
        break
      }
      case 'SS': {
        // Exit LEFT from pred, enter LEFT on succ (arrow points right)
        const leftX = Math.min(startX, endX) - cornerOffset
        if (differentRows) {
          points.push({ x: leftX, y: predY })
          points.push({ x: leftX, y: succY })
        } else {
          points.push({ x: leftX, y: predY })
          points.push({ x: leftX, y: routeY })
          points.push({ x: endX - cornerOffset, y: routeY })
          points.push({ x: endX - cornerOffset, y: succY })
        }
        break
      }
      case 'FF': {
        // Exit RIGHT from pred, enter RIGHT on succ (arrow points left)
        const rightX = Math.max(startX, endX) + cornerOffset
        if (differentRows) {
          points.push({ x: rightX, y: predY })
          points.push({ x: rightX, y: succY })
        } else {
          points.push({ x: rightX, y: predY })
          points.push({ x: rightX, y: routeY })
          points.push({ x: endX + cornerOffset, y: routeY })
          points.push({ x: endX + cornerOffset, y: succY })
        }
        break
      }
      case 'SF': {
        // Exit LEFT from pred, enter RIGHT on succ (arrow points left)
        // Go LEFT first, then route AROUND (not through) successor to approach from right
        const leftX = startX - cornerOffset
        const rightX = endX + cornerOffset
        // Always route above or below, never horizontally through the task row
        points.push({ x: leftX, y: predY })
        points.push({ x: leftX, y: routeY })
        points.push({ x: rightX, y: routeY })
        points.push({ x: rightX, y: succY })
        break
      }
    }

    points.push({ x: endX, y: succY })

    return {
      dependencyId: dependency.id,
      predecessorId,
      successorId,
      type,
      points,
      isCritical,
    }
  }
}
