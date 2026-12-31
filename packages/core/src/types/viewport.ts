/**
 * Viewport and virtualization type definitions.
 * Handles what's visible and computes virtualized render lists.
 */

import type { TaskId } from './task.ts'
import type { ITimelineColumn } from './timeline.ts'

/**
 * Viewport state representing the visible area
 */
export interface IViewport {
  readonly x: number // horizontal scroll position (pixels)
  readonly y: number // vertical scroll position (pixels)
  readonly width: number // visible width (pixels)
  readonly height: number // visible height (pixels)
  /** Height at the bottom where rows are covered, e.g. by a panel. Adds as much scroll space after the last row */
  readonly bottomInset?: number
}

export interface IViewportAxis {
  readonly scrollPosition: number
  readonly visibleSize: number
}

/**
 * Configuration for virtualization behavior
 */
export interface IVirtualizationConfig {
  readonly rowHeight: number
  /**
   * Number of extra rows/columns to render outside viewport
   * Improves scrolling smoothness
   */
  readonly overscan: number
  readonly headerHeight: number
}

/**
 * Information about a visible row
 */
export interface IVisibleRow {
  readonly taskId: TaskId
  readonly index: number // absolute row index in full list
  readonly y: number // pixel position from top
  readonly height: number
}

/**
 * Result of virtualization calculation
 */
export interface IVirtualizedResult {
  /**
   * Rows that should be rendered
   */
  readonly visibleRows: readonly IVisibleRow[]
  /**
   * Timeline columns that should be rendered
   */
  readonly visibleColumns: readonly ITimelineColumn[]
  /**
   * Total scrollable height
   */
  readonly totalHeight: number
  /**
   * Total scrollable width
   */
  readonly totalWidth: number
  /**
   * CSS transform offset for row container (for virtualization)
   */
  readonly offsetY: number
  /**
   * CSS transform offset for column container
   */
  readonly offsetX: number

  /**
   * Represents the width of a visible area or component in pixels.
   */
  readonly visibleWidth: number

  readonly visibleHeight: number

  readonly startIndexInclusiveX: number

  readonly startIndexInclusiveY: number

  readonly scaleX: number

  readonly scaleY: number

  /**
   * Scroll position in chart coordinates: the viewport position with the scale applied
   */
  readonly scrollX: number

  readonly scrollY: number
}
