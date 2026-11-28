export interface ITimeRange {
  readonly startDate: Date
  readonly endDate: Date
}

export function duration(range: ITimeRange): number {
  return range.endDate.getTime() - range.startDate.getTime()
}
