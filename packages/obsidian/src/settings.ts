import type { TimeScaleUnit } from '@arktikum/gantt-core'

export const TIME_SCALE_UNITS: readonly TimeScaleUnit[] = ['hour', 'day', 'week', 'month', 'quarter', 'year']

export interface GanttPluginSettings {
  defaultUnit: TimeScaleUnit
  defaultZoom: number
  rowHeight: number
  listWidth: number
}

export const DEFAULT_SETTINGS: GanttPluginSettings = {
  defaultUnit: 'day',
  defaultZoom: 40,
  rowHeight: 36,
  listWidth: 250,
}
