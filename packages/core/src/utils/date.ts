export const MS_PER_HOUR = 60 * 60 * 1000
export const MS_PER_DAY = 24 * MS_PER_HOUR

/** Timeline dates are UTC days, but today is the day in the user's time zone */
export function isToday(date: Date): boolean {
  const now = new Date()
  return sameDay(date, new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())))
}

/** Compares UTC days, which are always 24 hours long */
export function sameDay(dateA: Date, dateB: Date): boolean {
  return Math.floor(dateA.getTime() / MS_PER_DAY) === Math.floor(dateB.getTime() / MS_PER_DAY)
}