import type { GanttController } from '@/controller/GanttController.ts'
import type { TaskStore } from '@/core/TaskStore.ts'

import { toDay } from '@/utils/date.ts'

import { getExportedTasks } from './exportedTasks.ts'

const HEADER = ['#', 'Name', 'Level', 'Start', 'End', 'Duration (days)', 'Progress', 'Predecessors']

/** Without it, Excel doesn't read the text as UTF-8 */
const BYTE_ORDER_MARK = '\uFEFF'

export function toCsv(controller: GanttController, taskStore: TaskStore): string {
  const rows = getExportedTasks(controller, taskStore).map((task) => [
    task.rowNumber,
    escapeFormula(task.name),
    task.level + 1,
    task.start && toDay(task.start),
    task.end && toDay(task.end),
    task.duration,
    task.progress === undefined ? undefined : `${task.progress}%`,
    task.predecessors,
  ])
  return BYTE_ORDER_MARK + [HEADER, ...rows].map((row) => row.map(toField).join(',')).join('\r\n')
}

/** Excel runs a text that looks like a formula, and the names can come from a file of someone else */
function escapeFormula(text: string): string {
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
}

function toField(value: string | number | undefined = ''): string {
  const text = String(value)
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}
