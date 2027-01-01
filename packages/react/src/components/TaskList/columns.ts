export type TaskListColumn = 'start' | 'end' | 'duration' | 'progress' | 'predecessors'

interface ColumnConfig {
  name: string
  /** Shown in the header, where the space is limited */
  title: string
  width: number
}

export const COLUMNS: Record<TaskListColumn, ColumnConfig> = {
  start: { name: 'Start', title: 'Start', width: 72 },
  end: { name: 'End', title: 'End', width: 72 },
  duration: { name: 'Duration', title: 'Duration', width: 80 },
  progress: { name: 'Progress', title: '%', width: 48 },
  predecessors: { name: 'Predecessors', title: 'Predecessors', width: 104 },
}

export const ROW_NUMBERS_WIDTH = 28

/** Predecessors are row numbers, so the user needs to see them */
export function hasRowNumbers(columns: readonly TaskListColumn[] = []): boolean {
  return columns.includes('predecessors')
}

export function getColumnsWidth(columns: readonly TaskListColumn[] = []): number {
  const rowNumbersWidth = hasRowNumbers(columns) ? ROW_NUMBERS_WIDTH : 0
  return columns.reduce((sum, column) => sum + COLUMNS[column].width, rowNumbersWidth)
}
