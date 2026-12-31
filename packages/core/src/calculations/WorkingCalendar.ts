import type { ITimeRange } from '@/types/time.ts'
import type { ITimelineConfig } from '@/types/timeline.ts'

import { MS_PER_DAY } from '@/utils/date.ts'

const DAYS_PER_WEEK = 7
/** 1 January 1970, which UTC days are counted from, was a Thursday */
const FIRST_WEEKDAY = 4

/**
 * Converts dates to working time and back. Days off have no length in it, so tasks on Friday and on Monday are adjacent.
 */
export class WorkingCalendar {
  /** Days of a week that starts on `FIRST_WEEKDAY` */
  private readonly workingWeekdays: readonly number[]
  /** Only the ones on working weekdays, as numbers of UTC days */
  private readonly holidays: readonly number[]

  constructor({ workingDays, holidays }: Pick<ITimelineConfig, 'holidays' | 'workingDays'>) {
    const weekdays = Array.from({ length: DAYS_PER_WEEK }, (_, day) => day)
    const workingWeekdays = weekdays.filter((day) => workingDays.includes((day + FIRST_WEEKDAY) % DAYS_PER_WEEK))
    // Without working days there would be no time at all
    this.workingWeekdays = workingWeekdays.length > 0 ? workingWeekdays : weekdays

    const holidayDays = new Set(holidays.map((holiday) => Math.floor(holiday.getTime() / MS_PER_DAY)))
    this.holidays = [...holidayDays].filter((day) => this.isWorkingWeekday(day))
  }

  toWorkingTime({ startDate, endDate }: ITimeRange): ITimeRange {
    return { startDate: this.dateToWorkingTime(startDate), endDate: this.dateToWorkingTime(endDate) }
  }

  fromWorkingTime({ startDate, endDate }: ITimeRange): ITimeRange {
    const start = this.workingTimeToDate(startDate)
    if (endDate.getTime() === startDate.getTime()) {
      return { startDate: start, endDate: start }
    }
    // A task that ends with Friday must not end on Monday, though it is the same working time
    const lastMoment = this.workingTimeToDate(new Date(endDate.getTime() - 1))
    return { startDate: start, endDate: new Date(lastMoment.getTime() + 1) }
  }

  /** In working days. A range that is only on days off has its calendar length. */
  getDuration({ startDate, endDate }: ITimeRange): number {
    return (this.getWorkingLength(startDate, endDate) || endDate.getTime() - startDate.getTime()) / MS_PER_DAY
  }

  getEndDate(startDate: Date, duration: number): Date {
    const length = duration * MS_PER_DAY
    const calendarEnd = new Date(startDate.getTime() + length)
    if (this.getWorkingLength(startDate, calendarEnd) === 0) return calendarEnd

    const start = this.dateToWorkingTime(startDate)
    return this.fromWorkingTime({ startDate: start, endDate: new Date(start.getTime() + length) }).endDate
  }

  /** Keeps the duration */
  moveTo(range: ITimeRange, startDate: Date): ITimeRange {
    return { startDate, endDate: this.getEndDate(startDate, this.getDuration(range)) }
  }

  /** The start of the next or the previous working day for a day off, otherwise the date itself */
  skipDaysOff(date: Date, to: 'next' | 'previous' = 'next'): Date {
    const workingTime = this.dateToWorkingTime(date)
    const nextDate = this.workingTimeToDate(workingTime)
    if (to === 'next' || nextDate.getTime() === date.getTime()) return nextDate

    return this.workingTimeToDate(new Date(workingTime.getTime() - MS_PER_DAY))
  }

  addWorkingTime(date: Date, milliseconds: number): Date {
    return this.workingTimeToDate(new Date(this.dateToWorkingTime(date).getTime() + milliseconds))
  }

  private getWorkingLength(startDate: Date, endDate: Date): number {
    return this.dateToWorkingTime(endDate).getTime() - this.dateToWorkingTime(startDate).getTime()
  }

  private dateToWorkingTime(date: Date): Date {
    const day = Math.floor(date.getTime() / MS_PER_DAY)
    const isWorkingDay = this.isWorkingWeekday(day) && !this.holidays.includes(day)
    const timeOfDay = isWorkingDay ? date.getTime() - day * MS_PER_DAY : 0

    const week = Math.floor(day / DAYS_PER_WEEK)
    const weekday = day - week * DAYS_PER_WEEK
    const workingDays =
      week * this.workingWeekdays.length +
      this.workingWeekdays.filter((it) => it < weekday).length -
      this.holidays.filter((it) => it < day).length
    return new Date(workingDays * MS_PER_DAY + timeOfDay)
  }

  private workingTimeToDate(workingTime: Date): Date {
    const workingDay = Math.floor(workingTime.getTime() / MS_PER_DAY)
    const timeOfDay = workingTime.getTime() - workingDay * MS_PER_DAY

    // Every skipped holiday moves the day further, where it can meet the next holiday
    let skippedHolidays = 0
    let day = this.getDay(workingDay)
    for (;;) {
      const holidays = this.holidays.filter((it) => it <= day).length
      if (holidays === skippedHolidays) {
        return new Date(day * MS_PER_DAY + timeOfDay)
      }
      skippedHolidays = holidays
      day = this.getDay(workingDay + skippedHolidays)
    }
  }

  /** Ignores holidays */
  private getDay(workingDay: number): number {
    const week = Math.floor(workingDay / this.workingWeekdays.length)
    return week * DAYS_PER_WEEK + this.workingWeekdays[workingDay - week * this.workingWeekdays.length]!
  }

  private isWorkingWeekday(day: number): boolean {
    return this.workingWeekdays.includes(((day % DAYS_PER_WEEK) + DAYS_PER_WEEK) % DAYS_PER_WEEK)
  }
}
