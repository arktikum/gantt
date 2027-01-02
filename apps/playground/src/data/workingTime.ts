import type { ITaskComputed, ITimelineConfig } from '@arktikum/gantt-core'
import type { MsProject, MsProjectTask, MsProjectWorkingHours } from '@arktikum/ms-project-file'

import { getDeadlineDay, getLastDay, toDay } from '@arktikum/gantt-core'

import { HOLIDAYS } from './mockData.ts'

export type ProjectCalendar = Pick<MsProject, 'calendar' | 'minutesPerDay'>

type TaskDates = ITaskComputed['dates']
type ProjectDates = Pick<MsProjectTask, 'finish' | 'start'>

const MS_PER_MINUTE = 60 * 1000
const MS_PER_DAY = 24 * 60 * MS_PER_MINUTE
const MIDNIGHT = '00:00'

const STANDARD_HOURS: MsProjectWorkingHours[] = [
  { from: '08:00', to: '12:00' },
  { from: '13:00', to: '17:00' },
]

export const SAMPLE_CALENDAR: ProjectCalendar = {
  minutesPerDay: 8 * 60,
  calendar: {
    name: 'Standard',
    weekDays: [[], STANDARD_HOURS, STANDARD_HOURS, STANDARD_HOURS, STANDARD_HOURS, STANDARD_HOURS, []],
    exceptions: HOLIDAYS.map((date) => ({ start: toDay(date), finish: toDay(date), hours: [] })),
  },
}

/**
 * A working day of Microsoft Project, like from 8:00 to 17:00, is a whole day in the chart. Other times stay the same.
 * The chart keeps dates in UTC.
 */
export class WorkingTime {
  private readonly weekDays: MsProjectWorkingHours[][]
  private readonly usualHours: MsProjectWorkingHours[]
  private readonly exceptions: ReadonlyMap<string, MsProjectWorkingHours[]>
  private readonly minutesPerDay: number

  constructor({ calendar, minutesPerDay }: ProjectCalendar) {
    this.weekDays = calendar.weekDays
    const [sunday = [], ...otherDays] = calendar.weekDays
    this.usualHours = [...otherDays, sunday].find((hours) => hours.length > 0) ?? STANDARD_HOURS
    this.exceptions = new Map(
      calendar.exceptions.flatMap(({ start, finish, hours }) => getDays(start, finish).map((day) => [day, hours]))
    )
    this.minutesPerDay = minutesPerDay
  }

  /** The chart has the same hours for all working days */
  getTimelineConfig(): Pick<ITimelineConfig, 'holidays' | 'workingDays' | 'workingHours'> {
    return {
      workingHours: this.usualHours,
      workingDays: this.weekDays.flatMap((hours, day) => (hours.length > 0 ? [day] : [])),
      holidays: [...this.exceptions].filter(([, hours]) => hours.length === 0).map(([day]) => new Date(day)),
    }
  }

  /** Tasks without dates are shown today */
  toTaskDates({ start, finish }: ProjectDates): TaskDates {
    const firstDay = (start ?? finish ?? new Date().toISOString()).slice(0, 10)
    const from = start ?? this.getDayStart(firstDay)
    const to = finish ?? this.getDayEnd(firstDay)
    const lastDay = to.slice(0, 10)

    if (from === this.getDayStart(firstDay) && to === this.getDayEnd(lastDay)) {
      return { startDate: new Date(firstDay), endDate: getNextDay(lastDay) }
    }
    const startDate = toDate(from)
    const endDate = toDate(to)
    return { startDate, endDate: endDate > startDate ? endDate : getNextDay(firstDay) }
  }

  toMilestoneDate(dateTime: string | undefined): Date {
    const day = (dateTime ?? new Date().toISOString()).slice(0, 10)
    return dateTime === undefined || dateTime === this.getDayStart(day) ? new Date(day) : toDate(dateTime)
  }

  /** Exclusive like the end of a task, so the end of a working day is the next midnight */
  toDeadline(dateTime: string): Date {
    const day = dateTime.slice(0, 10)
    return dateTime === this.getDayEnd(day) ? getNextDay(day) : toDate(dateTime)
  }

  toProjectDeadline(deadline: Date): string {
    return this.toProjectDates(getDeadlineDay(deadline)).finish
  }

  toProjectDates(dates: TaskDates): Required<ProjectDates> {
    const { startDate, endDate } = dates
    const start = isMidnight(startDate) ? this.getDayStart(toDay(startDate)) : toDateTime(startDate)
    if (endDate <= startDate) {
      return { start, finish: start }
    }
    return { start, finish: isMidnight(endDate) ? this.getDayEnd(toDay(getLastDay(dates))) : toDateTime(endDate) }
  }

  /** In working minutes. A task that is only on days off has its calendar length. */
  getDuration({ start, finish }: Required<ProjectDates>): number {
    const [startTime, finishTime] = [toDate(start).getTime(), toDate(finish).getTime()]
    const workingTime = getDays(start.slice(0, 10), finish.slice(0, 10))
      .flatMap((day) =>
        this.getHours(day).map(({ from, to }) => {
          const end = to === MIDNIGHT ? getNextDay(day) : toDate(`${day}T${to}:00`)
          return Math.min(finishTime, end.getTime()) - Math.max(startTime, toDate(`${day}T${from}:00`).getTime())
        })
      )
      .reduce((sum, time) => sum + Math.max(time, 0), 0)
    const daysOff = Math.ceil((finishTime - startTime) / MS_PER_DAY)
    return workingTime / MS_PER_MINUTE || daysOff * this.minutesPerDay
  }

  private getHours(day: string): MsProjectWorkingHours[] {
    return this.exceptions.get(day) ?? this.weekDays[new Date(day).getUTCDay()] ?? []
  }

  private getDayStart(day: string): string {
    const hours = this.getHours(day)[0] ?? this.usualHours[0]!
    return `${day}T${hours.from}:00`
  }

  private getDayEnd(day: string): string {
    const hours = this.getHours(day).at(-1) ?? this.usualHours.at(-1)!
    return hours.to === MIDNIGHT ? toDateTime(getNextDay(day)) : `${day}T${hours.to}:00`
  }
}

function getDays(first: string, last: string): string[] {
  const count = (Date.parse(last) - Date.parse(first)) / MS_PER_DAY + 1
  return Array.from({ length: count }, (_, index) => toDay(new Date(Date.parse(first) + index * MS_PER_DAY)))
}

function getNextDay(day: string): Date {
  return new Date(Date.parse(day) + MS_PER_DAY)
}

function isMidnight(date: Date): boolean {
  return date.getTime() % MS_PER_DAY === 0
}

function toDate(dateTime: string): Date {
  return new Date(`${dateTime}Z`)
}

/** Dragged tasks can have seconds, which Microsoft Project doesn't use */
function toDateTime(date: Date): string {
  return `${date.toISOString().slice(0, 'YYYY-MM-DDTHH:MM'.length)}:00`
}
