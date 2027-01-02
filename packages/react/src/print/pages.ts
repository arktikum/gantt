import type { GanttController, ITimelineConfig, TaskStore, TimeScaleUnit } from '@arktikum/gantt-core'

import { TimelineCalculator } from '@arktikum/gantt-core'

export type PrintPaper = 'A4' | 'A3' | 'A1' | 'Letter'

export interface PrintPageOptions {
  /** `'A4'` by default */
  paper?: PrintPaper
  /** `'landscape'` by default */
  orientation?: 'landscape' | 'portrait'
}

interface Size {
  width: number
  height: number
}

/** In millimeters, for the landscape orientation */
const PAPERS: Record<PrintPaper, Size> = {
  A4: { width: 297, height: 210 },
  A3: { width: 420, height: 297 },
  A1: { width: 841, height: 594 },
  Letter: { width: 279.4, height: 215.9 },
}

const PX_PER_MM = 96 / 25.4
const FOOTER_MM = 6

export const MARGIN_MM = 10
export const HEADER_HEIGHT = 48
/** Text on paper is readable at a smaller size than on the screen */
export const SCALE = 0.75

/** The smallest widths where the labels of the columns still fit */
const COLUMN_WIDTHS: readonly [TimeScaleUnit, number][] = [
  ['day', 24],
  ['week', 30],
  ['month', 36],
  ['quarter', 36],
  ['year', 0],
]

/** In millimeters */
export function getPaperSize({ paper = 'A4', orientation = 'landscape' }: PrintPageOptions): Size {
  const { width, height } = PAPERS[paper]
  return orientation === 'landscape' ? { width, height } : { width: height, height: width }
}

/** In pixels, before the content is scaled down */
export function getContentSize(options: PrintPageOptions): Size {
  const { width, height } = getPaperSize(options)
  return {
    width: ((width - 2 * MARGIN_MM) * PX_PER_MM) / SCALE,
    height: ((height - 2 * MARGIN_MM - FOOTER_MM) * PX_PER_MM) / SCALE,
  }
}

export function getRowsPerPage(controller: GanttController, options: PrintPageOptions): number {
  return Math.floor((getContentSize(options).height - HEADER_HEIGHT) / controller.getRowHeight())
}

export function countPrintPages(
  controller: GanttController,
  taskStore: TaskStore,
  options: PrintPageOptions = {}
): number {
  return Math.ceil(taskStore.visibleSize / getRowsPerPage(controller, options))
}

/** Uses the most detailed columns that fit */
export function fitTimeline(config: ITimelineConfig, width: number): ITimelineConfig {
  for (const [unit, minWidth] of COLUMN_WIDTHS) {
    const unitWidth = 1000
    const timeline = new TimelineCalculator({ ...config, unit, pixelsPerUnit: unitWidth })
    const pixelsPerUnit = width / Math.ceil(timeline.getTotalWidth() / unitWidth)
    if (pixelsPerUnit >= minWidth) return { ...config, unit, pixelsPerUnit }
  }
  return config
}

/** The dates of the visible tasks, with space for the links before the bars and the names after them */
export function getPrintedDates(taskStore: TaskStore): Pick<ITimelineConfig, 'startDate' | 'endDate'> {
  let start = Infinity
  let end = -Infinity
  for (let index = 0; index < taskStore.visibleSize; index++) {
    const id = taskStore.getAt(index)!
    // An expanded summary may be longer than its subtasks that match the filter
    if (taskStore.get(id)!.type === 'summary' && !taskStore.isCollapsed(id)) continue

    const { startDate, endDate } = taskStore.getTaskDates(id)!
    start = Math.min(start, startDate.getTime())
    end = Math.max(end, endDate.getTime())
  }
  if (start > end) return taskStore.getProjectDates() ?? { startDate: new Date(), endDate: new Date() }

  const duration = end - start
  return { startDate: new Date(start - duration * 0.02), endDate: new Date(end + duration * 0.2) }
}
