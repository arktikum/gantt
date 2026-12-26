/**
 * Timeline type definitions.
 * Handles time scale configuration and date-to-pixel conversions.
 */

/**
 * Time scale granularity options
 */
export type TimeScaleUnit = 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year'

/**
 * Timeline configuration
 */
export interface ITimelineConfig {
  readonly startDate: Date
  readonly endDate: Date
  readonly unit: TimeScaleUnit
  readonly pixelsPerUnit: number
  /**
   * Snap dragged dates to whole UTC hours or days
   * Default: no snapping
   */
  readonly snapTo?: 'hour' | 'day'
  /**
   * Working days (0=Sunday, 1=Monday, ... 6=Saturday)
   * Default: [1, 2, 3, 4, 5] (Monday-Friday)
   */
  readonly workingDays: readonly number[]
  /**
   * Holiday dates to exclude from working days
   */
  readonly holidays: readonly Date[]
}

/**
 * Read-only interface for timeline calculations
 */
export interface ITimelineReader {
  dateToPixel(date: Date): number
  pixelToDate(pixel: number): Date
  getTotalWidth(): number
  isWorkingDay(date: Date): boolean
}

/**
 * Timeline column for header rendering
 */
export interface ITimelineColumn {
  readonly date: Date
  readonly endDate: Date
  readonly label: string
  readonly x: number
  readonly width: number
  readonly isWeekend: boolean
  readonly isHoliday: boolean
  readonly isToday: boolean
}
