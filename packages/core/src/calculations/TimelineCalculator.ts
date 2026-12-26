/**
 * TimelineCalculator - Single responsibility: Time-to-pixel conversions
 *
 * Handles all coordinate transformations between date space and pixel space.
 * Dates are read in UTC, because a date like '2024-01-01' is parsed as midnight UTC.
 */

import type { ITimelineConfig, ITimelineReader, TimeScaleUnit } from '@/types/index.ts'

import { DEFAULT_TIMELINE_CONFIG } from '@/types/index.ts'
import { MS_PER_DAY, MS_PER_HOUR, sameDay } from '@/utils/date.ts'
import { LRU } from '@/utils/lru.ts'

const LABEL_CACHE = new LRU<string, string>(1000)
const HOUR_FORMAT = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })
const DAY_FORMAT = new Intl.DateTimeFormat(undefined, { day: 'numeric', timeZone: 'UTC' })
const MONTH_FORMAT = new Intl.DateTimeFormat(undefined, { month: 'short', timeZone: 'UTC' })

export class TimelineCalculator implements ITimelineReader {
  private _config: ITimelineConfig
  private _firstColumnDate: Date

  constructor(config: Partial<ITimelineConfig> = {}) {
    this._config = { ...DEFAULT_TIMELINE_CONFIG, ...config }
    this._firstColumnDate = this.getFirstColumnDate()
  }

  get config(): ITimelineConfig {
    return this._config
  }

  updateConfig(updates: Partial<ITimelineConfig>): void {
    this._config = { ...this._config, ...updates }
    this._firstColumnDate = this.getFirstColumnDate()
  }

  getColumnDate(index: number): Date {
    return this.addUnit(this._firstColumnDate, this._config.unit, index)
  }

  dateToPixel(date: Date): number {
    const units = Math.max(0, this.getUnitCountBetween(this._firstColumnDate, date))
    const floorDate = this.getColumnDate(units)
    const nextDate = this.getColumnDate(units + 1)
    const floorDatePixels = units * this._config.pixelsPerUnit
    const intermediatePixels = Math.floor(
      ((date.getTime() - floorDate.getTime()) / (nextDate.getTime() - floorDate.getTime())) * this._config.pixelsPerUnit
    )
    return floorDatePixels + intermediatePixels
  }

  pixelToDate(pixel: number): Date {
    const unitIndex = Math.floor(pixel / this._config.pixelsPerUnit)
    const fraction = pixel / this._config.pixelsPerUnit - unitIndex

    const unitDate = this.getColumnDate(unitIndex)
    const nextUnitDate = this.getColumnDate(unitIndex + 1)

    const unitMs = unitDate.getTime()
    const nextUnitMs = nextUnitDate.getTime()
    const interpolatedMs = unitMs + fraction * (nextUnitMs - unitMs)

    return new Date(interpolatedMs)
  }

  /** Returns the date unchanged unless `snapTo` is set */
  snapDate(date: Date, round: (value: number) => number = Math.round): Date {
    const { snapTo } = this._config
    if (!snapTo) return date

    const step = snapTo === 'hour' ? MS_PER_HOUR : MS_PER_DAY
    return new Date(round(date.getTime() / step) * step)
  }

  getTotalWidth(): number {
    return this.dateToPixel(this._config.endDate)
  }

  isWorkingDay(date: Date): boolean {
    const dayOfWeek = date.getUTCDay()
    return this._config.workingDays.includes(dayOfWeek) && !this.isHoliday(date)
  }

  isHoliday(date: Date): boolean {
    return this._config.holidays.some((holiday) => sameDay(holiday, date))
  }

  isWeekend(date: Date): boolean {
    const day = date.getUTCDay()
    return day === 0 || day === 6
  }

  isWeekendColumn(columnStart: Date): boolean {
    return this.isColumnWithinDay() && this.isWeekend(columnStart)
  }

  isHolidayColumn(columnStart: Date): boolean {
    return this.isColumnWithinDay() && this.isHoliday(columnStart)
  }

  /** Columns start at the beginning of their period, as their labels suggest */
  private getFirstColumnDate(): Date {
    const { startDate, unit } = this._config
    const year = startDate.getUTCFullYear()
    const month = startDate.getUTCMonth()
    const day = startDate.getUTCDate()

    switch (unit) {
      case 'hour':
        return new Date(Date.UTC(year, month, day, startDate.getUTCHours()))
      case 'day':
        return new Date(Date.UTC(year, month, day))
      case 'week':
        return new Date(Date.UTC(year, month, day + 1 - (startDate.getUTCDay() || 7)))
      case 'month':
        return new Date(Date.UTC(year, month))
      case 'quarter':
        return new Date(Date.UTC(year, month - (month % 3)))
      case 'year':
        return new Date(Date.UTC(year, 0))
    }
  }

  private isColumnWithinDay(): boolean {
    return this._config.unit === 'hour' || this._config.unit === 'day'
  }

  /** Counts only complete units, rounding partial ones down */
  getUnitCountBetween(startDate: Date, endDate: Date): number {
    const ms = endDate.getTime() - startDate.getTime()
    switch (this._config.unit) {
      case 'hour':
        return Math.floor(ms / MS_PER_HOUR)
      case 'day':
        return Math.floor(ms / MS_PER_DAY)
      case 'week':
        return Math.floor(ms / MS_PER_DAY / 7)
      case 'month':
        return (
          (endDate.getUTCFullYear() - startDate.getUTCFullYear()) * 12 +
          (endDate.getUTCMonth() - startDate.getUTCMonth())
        )
      case 'quarter':
        return (
          (endDate.getUTCFullYear() - startDate.getUTCFullYear()) * 4 +
          (Math.floor(endDate.getUTCMonth() / 3) - Math.floor(startDate.getUTCMonth() / 3))
        )
      case 'year':
        return endDate.getUTCFullYear() - startDate.getUTCFullYear()
    }
  }

  addUnit(date: Date, unit: TimeScaleUnit, count: number): Date {
    const result = new Date(date)

    switch (unit) {
      case 'hour':
        result.setUTCHours(result.getUTCHours() + count)
        break
      case 'day':
        result.setUTCDate(result.getUTCDate() + count)
        break
      case 'week':
        result.setUTCDate(result.getUTCDate() + count * 7)
        break
      case 'month':
        result.setUTCMonth(result.getUTCMonth() + count)
        break
      case 'quarter':
        result.setUTCMonth(result.getUTCMonth() + count * 3)
        break
      case 'year':
        result.setUTCFullYear(result.getUTCFullYear() + count)
        break
    }

    return result
  }

  formatDate(date: Date, unit: TimeScaleUnit): string {
    const cacheKey = `${date.getTime()}-${unit}`
    const cached = LABEL_CACHE.get(cacheKey)
    if (cached) {
      return cached
    }

    const result = this.doFormatDate(date, unit)
    LABEL_CACHE.put(cacheKey, result)
    return result
  }

  private doFormatDate(date: Date, unit: TimeScaleUnit): string {
    switch (unit) {
      case 'hour':
        return HOUR_FORMAT.format(date)
      case 'day':
        return DAY_FORMAT.format(date)
      case 'week':
        return `W${this.getWeekNumber(date)}`
      case 'month':
        return MONTH_FORMAT.format(date)
      case 'quarter':
        return `Q${Math.floor(date.getUTCMonth() / 3) + 1}`
      case 'year':
        return date.getUTCFullYear().toString()
    }
  }

  /**
   * Get ISO week number
   */
  getWeekNumber(date: Date): number {
    const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
    const dayNum = d.getUTCDay() || 7
    d.setUTCDate(d.getUTCDate() + 4 - dayNum)
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
    return Math.ceil(((d.getTime() - yearStart.getTime()) / MS_PER_DAY + 1) / 7)
  }
}
