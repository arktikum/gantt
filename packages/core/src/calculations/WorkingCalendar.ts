import type { ITimeRange } from '@/types/time.ts'
import type { ITimelineConfig, IWorkingHours } from '@/types/timeline.ts'

import { MS_PER_DAY } from '@/utils/date.ts'

const DAYS_PER_WEEK = 7
/** 1 January 1970, which UTC days are counted from, was a Thursday */
const FIRST_WEEKDAY = 4

type WorkingCalendarConfig = Pick<ITimelineConfig, 'holidays' | 'workingDays' | 'workingHours'>

/** In milliseconds since midnight */
interface Hours {
  start: number
  end: number
}

const WHOLE_DAY: Hours = { start: 0, end: MS_PER_DAY }

/**
 * Converts dates to working time and back. Days off have no length in it, so tasks on Friday and on Monday are adjacent.
 * Every working day is `MS_PER_DAY` long there, and nights and breaks have no length either.
 */
export class WorkingCalendar {
  /** Days of a week that starts on `FIRST_WEEKDAY` */
  private readonly workingWeekdays: readonly number[]
  /** Only the ones on working weekdays, as numbers of UTC days */
  private readonly holidays: readonly number[]
  private readonly workingHours: readonly Hours[]
  /** In milliseconds */
  private readonly workingDayLength: number

  constructor({ workingDays, holidays, workingHours = [] }: WorkingCalendarConfig) {
    const weekdays = Array.from({ length: DAYS_PER_WEEK }, (_, day) => day)
    const workingWeekdays = weekdays.filter((day) => workingDays.includes((day + FIRST_WEEKDAY) % DAYS_PER_WEEK))
    // Without working days there would be no time at all
    this.workingWeekdays = workingWeekdays.length > 0 ? workingWeekdays : weekdays

    const holidayDays = new Set(holidays.map((holiday) => Math.floor(holiday.getTime() / MS_PER_DAY)))
    this.holidays = [...holidayDays].filter((day) => this.isWorkingWeekday(day))

    this.workingHours = workingHours.length > 0 ? workingHours.map(parseHours) : [WHOLE_DAY]
    this.workingDayLength = this.workingHours.reduce((sum, { start, end }) => sum + end - start, 0)
  }

  toWorkingTime({ startDate, endDate }: ITimeRange): ITimeRange {
    return { startDate: this.dateToWorkingTime(startDate), endDate: this.dateToWorkingTime(endDate) }
  }

  fromWorkingTime({ startDate, endDate }: ITimeRange): ITimeRange {
    const start = this.workingTimeToDate(startDate)
    if (endDate.getTime() === startDate.getTime()) {
      return { startDate: start, endDate: start }
    }
    return { startDate: start, endDate: this.workingTimeToEndDate(endDate) }
  }

  /** In working days. A range without working time has its calendar length. */
  getDuration({ startDate, endDate }: ITimeRange): number {
    return (this.getWorkingLength(startDate, endDate) || endDate.getTime() - startDate.getTime()) / MS_PER_DAY
  }

  getEndDate(startDate: Date, duration: number): Date {
    const length = duration * MS_PER_DAY
    const calendarEnd = new Date(startDate.getTime() + length)
    const start = this.dateToWorkingTime(startDate)
    const isBeforeWork = this.isWorkingDay(getDay(startDate)) && start.getTime() % MS_PER_DAY === 0
    const hasNoWork = this.getWorkingLength(startDate, calendarEnd) === 0
    if (length === 0 || (hasNoWork && !isBeforeWork)) return calendarEnd

    return this.fromWorkingTime({ startDate: start, endDate: new Date(start.getTime() + length) }).endDate
  }

  /** Keeps the duration */
  moveTo(range: ITimeRange, startDate: Date): ITimeRange {
    return { startDate, endDate: this.getEndDate(startDate, this.getDuration(range)) }
  }

  /** The start of the next or the previous working day for a day off, otherwise the date itself */
  skipDaysOff(date: Date, to: 'next' | 'previous' = 'next'): Date {
    if (this.isWorkingDay(getDay(date))) return date

    const nextDay = this.dateToWorkingTime(date).getTime()
    return this.workingTimeToDate(new Date(to === 'next' ? nextDay : nextDay - MS_PER_DAY))
  }

  /** In milliseconds of working time */
  getWorkingLength(startDate: Date, endDate: Date): number {
    return this.dateToWorkingTime(endDate).getTime() - this.dateToWorkingTime(startDate).getTime()
  }

  addWorkingTime(date: Date, milliseconds: number): Date {
    return this.workingTimeToDate(new Date(this.dateToWorkingTime(date).getTime() + milliseconds))
  }

  private dateToWorkingTime(date: Date): Date {
    const day = getDay(date)
    const workedTime = this.isWorkingDay(day) ? this.getWorkedTime(date.getTime() - day * MS_PER_DAY) : 0

    const week = Math.floor(day / DAYS_PER_WEEK)
    const weekday = day - week * DAYS_PER_WEEK
    const workingDays =
      week * this.workingWeekdays.length +
      this.workingWeekdays.filter((it) => it < weekday).length -
      this.holidays.filter((it) => it < day).length
    return new Date(workingDays * MS_PER_DAY + workedTime)
  }

  /** From 0 to `MS_PER_DAY`, which is the end of the working day */
  private getWorkedTime(timeOfDay: number): number {
    const worked = this.workingHours.reduce(
      (sum, { start, end }) => sum + Math.max(Math.min(timeOfDay, end) - start, 0),
      0
    )
    return Math.round((worked / this.workingDayLength) * MS_PER_DAY)
  }

  private workingTimeToDate(workingTime: Date): Date {
    const workingDay = getDay(workingTime)
    const workedTime = workingTime.getTime() - workingDay * MS_PER_DAY
    return new Date(this.getMidnight(workingDay) + this.getTimeOfDay(workedTime))
  }

  /** A task that ends with Friday must not end on Monday, though it is the same working time */
  private workingTimeToEndDate(workingTime: Date): Date {
    const workingDay = Math.ceil(workingTime.getTime() / MS_PER_DAY) - 1
    const workedTime = workingTime.getTime() - workingDay * MS_PER_DAY
    return new Date(this.getMidnight(workingDay) + this.getTimeOfDay(workedTime, true))
  }

  /** The start and the end of a working day are midnights, so that tasks keep taking whole days */
  private getTimeOfDay(workedTime: number, isEnd = false): number {
    if (workedTime === 0) return 0
    if (workedTime === MS_PER_DAY) return MS_PER_DAY

    let rest = Math.round((workedTime / MS_PER_DAY) * this.workingDayLength)
    for (const { start, end } of this.workingHours) {
      // A break starts at the end of a task, and ends at the start of the next one
      if (rest < end - start || (isEnd && rest === end - start)) return start + rest
      rest -= end - start
    }
    return MS_PER_DAY
  }

  private getMidnight(workingDay: number): number {
    // Every skipped holiday moves the day further, where it can meet the next holiday
    let skippedHolidays = 0
    let day = this.getDayWithoutHolidays(workingDay)
    for (;;) {
      const holidays = this.holidays.filter((it) => it <= day).length
      if (holidays === skippedHolidays) {
        return day * MS_PER_DAY
      }
      skippedHolidays = holidays
      day = this.getDayWithoutHolidays(workingDay + skippedHolidays)
    }
  }

  private getDayWithoutHolidays(workingDay: number): number {
    const week = Math.floor(workingDay / this.workingWeekdays.length)
    return week * DAYS_PER_WEEK + this.workingWeekdays[workingDay - week * this.workingWeekdays.length]!
  }

  private isWorkingDay(day: number): boolean {
    return this.isWorkingWeekday(day) && !this.holidays.includes(day)
  }

  private isWorkingWeekday(day: number): boolean {
    return this.workingWeekdays.includes(((day % DAYS_PER_WEEK) + DAYS_PER_WEEK) % DAYS_PER_WEEK)
  }
}

function getDay(date: Date): number {
  return Math.floor(date.getTime() / MS_PER_DAY)
}

function parseHours({ from, to }: IWorkingHours): Hours {
  return { start: parseTime(from), end: parseTime(to) || MS_PER_DAY }
}

function parseTime(time: string): number {
  return Date.parse(`1970-01-01T${time}Z`)
}
