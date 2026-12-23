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
  ITaskLayout,
  IVirtualizationConfig,
  MILESTONE_RADIUS,
  Task,
} from '@/types/index.ts'
import { TaskStore } from '@/core'
import { ITimeRange } from '@/types/time.ts'

import { routeDependency } from './routeDependency.ts'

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

    return {
      dependencyId: dependency.id,
      predecessorId,
      successorId,
      type,
      points: routeDependency(type, { x: startX, y: predY }, { x: endX, y: succY }, rowHeight),
      isCritical,
    }
  }
}
