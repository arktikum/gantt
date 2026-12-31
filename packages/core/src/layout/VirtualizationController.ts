/**
 * VirtualizationController - Single responsibility: Visible items computation
 *
 * Calculates which rows and columns are visible in the current viewport,
 * implementing both vertical (row) and horizontal (time) virtualization.
 */

import type { TimelineCalculator } from '@/calculations/TimelineCalculator.ts'
import type {
  ITimelineColumn,
  IViewport,
  IVirtualizationConfig,
  IVirtualizedResult,
  IVisibleRow,
} from '@/types/index.ts'
import { DEFAULT_VIRTUALIZATION_CONFIG } from '@/types/index.ts'

import { TimelineVirtualization } from '@/layout/TimelineVirtualization.ts'
import { DataVirtualization } from '@/virtualization/DataVirtualization.ts'
import { ConstantHeightIndexVirtualization } from '@/virtualization/IndexVirualization.ts'
import { TaskStore } from '@/core'
import { requireNotNull } from '@/utils/require.ts'
import { IViewportAxis } from '@/types/viewport.ts'
import { MAX_SCROLL_AXIS_SIZE } from '@/layout/constants.ts'

interface IVirtualizedAxisResult<TypeT> {
  items: TypeT[]
  startIndexInclusive: number
  offsetPx: number
  visibleSizePx: number
}

export class VirtualizationController {
  private _config: IVirtualizationConfig

  constructor(
    config: Partial<IVirtualizationConfig> = {},
    private timeline: TimelineCalculator,
    private taskStore: TaskStore
  ) {
    this._config = { ...DEFAULT_VIRTUALIZATION_CONFIG, ...config }
  }

  get config(): IVirtualizationConfig {
    return this._config
  }

  private get totalWidth(): number {
    return this.timeline.getTotalWidth()
  }

  private getTotalHeight({ bottomInset = 0 }: IViewport): number {
    return this.taskStore.visibleSize * this._config.rowHeight + bottomInset
  }

  private scaleX(viewport: IViewport): number {
    return this.totalWidth - MAX_SCROLL_AXIS_SIZE > 1
      ? (this.totalWidth - viewport.width) / (MAX_SCROLL_AXIS_SIZE - viewport.width)
      : 1
  }

  private scaleY(viewport: IViewport): number {
    const totalHeight = this.getTotalHeight(viewport)
    return totalHeight - MAX_SCROLL_AXIS_SIZE > 1
      ? (totalHeight - viewport.height) / (MAX_SCROLL_AXIS_SIZE - viewport.height)
      : 1
  }

  compute(viewport: IViewport): IVirtualizedResult {
    const { overscan } = this._config

    const totalWidth = Math.max(this.totalWidth, viewport.width)
    const totalHeight = this.getTotalHeight(viewport)
    const scaleX = this.scaleX(viewport)
    const scaleY = this.scaleY(viewport)
    const upscaledViewport = upscaleViewport(viewport, scaleX, scaleY)

    const xAxis = { scrollPosition: upscaledViewport.x, visibleSize: upscaledViewport.width }
    const yAxis = { scrollPosition: upscaledViewport.y, visibleSize: upscaledViewport.height }

    const rowResult = this.computeVisibleRows(yAxis, overscan)
    const columnResult = this.computeVisibleColumns(xAxis, overscan)

    return {
      visibleRows: rowResult.items,
      visibleColumns: columnResult.items,
      startIndexInclusiveY: rowResult.startIndexInclusive,
      startIndexInclusiveX: columnResult.startIndexInclusive,
      totalHeight: Math.min(totalHeight, MAX_SCROLL_AXIS_SIZE),
      totalWidth: Math.min(totalWidth, MAX_SCROLL_AXIS_SIZE),
      offsetY: rowResult.offsetPx,
      offsetX: columnResult.offsetPx,
      scaleX: scaleX,
      scaleY: scaleY,
      scrollX: upscaledViewport.x,
      scrollY: upscaledViewport.y,
      visibleWidth: columnResult.visibleSizePx,
      visibleHeight: rowResult.visibleSizePx,
    }
  }

  private computeVisibleRows(viewport: IViewportAxis, overscan: number): IVirtualizedAxisResult<IVisibleRow> {
    const { rowHeight } = this._config
    const visibleRowsCount = this.taskStore.visibleSize

    if (visibleRowsCount === 0) {
      return {
        items: [],
        startIndexInclusive: -1,
        offsetPx: 0,
        visibleSizePx: 0,
      }
    }

    const virtualization = new DataVirtualization(
      new ConstantHeightIndexVirtualization(rowHeight, visibleRowsCount, overscan),
      (rowIndex) => requireNotNull(this.taskStore.getAt(rowIndex))
    )

    const { visibleData, startIndexInclusive, endIndexInclusive } = virtualization.computeVisible(viewport)

    const visibleRows: IVisibleRow[] = visibleData.map((it) => {
      return {
        taskId: it.item,
        index: it.index,
        y: it.index * rowHeight,
        height: rowHeight,
      }
    })

    return {
      items: visibleRows,
      startIndexInclusive: startIndexInclusive,
      offsetPx: startIndexInclusive * rowHeight,
      visibleSizePx: (endIndexInclusive - startIndexInclusive + 1) * (visibleRows[0]?.height ?? 36),
    }
  }

  private computeVisibleColumns(viewport: IViewportAxis, overscan: number): IVirtualizedAxisResult<ITimelineColumn> {
    const virtualization = new TimelineVirtualization(this.timeline, overscan, viewport.visibleSize)
    const visibleColumns = virtualization.computeVisible(viewport)

    // Use index-based calculation (same as offsetY for rows) to avoid
    // precision issues from date-to-pixel conversion
    const offsetX = visibleColumns.startIndexInclusive * this.timeline.config.pixelsPerUnit
    const visibleWidth =
      Math.max(0, visibleColumns.endIndexInclusive - visibleColumns.startIndexInclusive) *
      this.timeline.config.pixelsPerUnit

    return {
      items: visibleColumns.visibleData.map((it) => it.item),
      startIndexInclusive: visibleColumns.startIndexInclusive,
      offsetPx: offsetX,
      visibleSizePx: visibleWidth,
    }
  }

  scrollToTask(rowIndex: number, taskStartDate: Date, taskEndDate: Date, currentViewport: IViewport): IViewport {
    const scaleX = this.scaleX(currentViewport)
    const scaleY = this.scaleY(currentViewport)
    const upscaledViewport = upscaleViewport(currentViewport, scaleX, scaleY)
    let newX = upscaledViewport.x

    const taskStartX = this.timeline.dateToPixel(taskStartDate)
    const taskEndX = this.timeline.dateToPixel(taskEndDate)
    const viewportRight = upscaledViewport.x + upscaledViewport.width

    if (taskStartX < upscaledViewport.x) {
      newX = Math.max(0, taskStartX - 20)
    } else if (taskEndX > viewportRight) {
      newX = taskEndX - upscaledViewport.width + 20
    }

    return {
      ...upscaledViewport,
      x: downscalePx(Math.max(0, newX), scaleX),
      y: this.scrollToTaskVertically(rowIndex, currentViewport).y,
    }
  }

  scrollToTaskVertically(rowIndex: number, currentViewport: IViewport): IViewport {
    const scaleX = this.scaleX(currentViewport)
    const scaleY = this.scaleY(currentViewport)
    const upscaledViewport = upscaleViewport(currentViewport, scaleX, scaleY)

    const { rowHeight } = this._config
    const rowTop = rowIndex * rowHeight
    const rowBottom = rowTop + rowHeight
    const uncoveredHeight = upscaledViewport.height - (currentViewport.bottomInset ?? 0)
    let newY = upscaledViewport.y

    if (rowTop < upscaledViewport.y) {
      newY = rowTop
    } else if (rowBottom > upscaledViewport.y + uncoveredHeight) {
      newY = rowBottom - uncoveredHeight
    }

    return { ...currentViewport, y: downscalePx(Math.max(0, newY), scaleY) }
  }

  scrollToDate(date: Date, currentViewport: IViewport, alignment: 'start' | 'center' | 'end' = 'center'): IViewport {
    const scaleX = this.scaleX(currentViewport)
    const scaleY = this.scaleY(currentViewport)
    const upscaledViewport = upscaleViewport(currentViewport, scaleX, scaleY)

    const dateX = this.timeline.dateToPixel(date)
    let newX: number

    switch (alignment) {
      case 'start':
        newX = dateX
        break
      case 'center':
        newX = dateX - upscaledViewport.width / 2
        break
      case 'end':
        newX = dateX - upscaledViewport.width
        break
    }

    return {
      ...upscaledViewport,
      x: Math.max(0, downscalePx(newX, scaleX)),
    }
  }
}

function downscalePx(value: number, scale: number): number {
  if (scale <= 1) {
    return value
  }
  return value / scale
}

function upscaleViewport(viewport: IViewport, scaleX: number, scaleY: number): IViewport {
  return {
    x: scaleX > 1 ? viewport.x * scaleX : viewport.x,
    y: scaleY > 1 ? viewport.y * scaleY : viewport.y,
    width: viewport.width,
    height: viewport.height,
  }
}
