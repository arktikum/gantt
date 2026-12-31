export type TaskListColumn = 'start' | 'end' | 'progress'

interface ColumnConfig {
  name: string
  /** Shown in the header, where the space is limited */
  title: string
  width: number
}

export const COLUMNS: Record<TaskListColumn, ColumnConfig> = {
  start: { name: 'Start', title: 'Start', width: 72 },
  end: { name: 'End', title: 'End', width: 72 },
  progress: { name: 'Progress', title: '%', width: 48 },
}

export function getColumnsWidth(columns: readonly TaskListColumn[] = []): number {
  return columns.reduce((sum, column) => sum + COLUMNS[column].width, 0)
}
