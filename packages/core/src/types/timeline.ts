/**
 * Timeline type definitions.
 * Handles time scale configuration and date-to-pixel conversions.
 */

/**
 * Time scale granularity options
 */
export type TimeScaleUnit = 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year'

/**
 * Times of a day like 08:00. Midnight is always 00:00, also at the end of a day.
 */
export interface IWorkingHours {
  readonly from: string
  readonly to: string
}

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
  /**
   * UTC hours of every working day, in order. A duration of 1 day is then all of them, and not 24 hours.
   * Default: the whole day
   */
  readonly workingHours?: readonly IWorkingHours[]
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
