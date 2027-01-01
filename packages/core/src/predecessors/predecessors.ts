import type { GanttController } from '@/controller/GanttController.ts'
import type { TaskStore } from '@/core/TaskStore.ts'
import type { DependencyType, TaskId } from '@/types/index.ts'

import { MS_PER_DAY } from '@/utils/date.ts'

interface Predecessor {
  rowNumber: number
  type: DependencyType
  /** In days */
  lag: number
}

/** 3, 3SS, 3FS+2 days, 3FF-1d */
const PREDECESSOR = /^(\d+)\s*(FS|SS|FF|SF)?\s*(?:([+-])\s*(\d{1,4}(?:\.\d+)?)\s*(?:d|days?)?)?$/i

/** 3FS+1,5 is either a lag of 1.5 days or also row 5 */
const UNCLEAR_LAG = /([^\s,;]*\s*[+-]\s*\d+),(\d+)/

export function getPredecessorsText(controller: GanttController, taskStore: TaskStore, taskId: TaskId): string {
  return getPredecessors(controller, taskStore, taskId)
    .toSorted((a, b) => a.rowNumber - b.rowNumber)
    .map(toText)
    .join(', ')
}

export function getPredecessorsError(
  controller: GanttController,
  taskStore: TaskStore,
  taskId: TaskId,
  text: string
): string | undefined {
  const unclear = UNCLEAR_LAG.exec(text)
  if (unclear) {
    const [match, lag, digits] = unclear
    return `"${match}" is unclear. Write ${lag}.${digits} for a part of a day, or ${lag}, ${digits} for two rows.`
  }

  for (const part of splitText(text)) {
    const predecessor = parsePredecessor(part)
    if (!predecessor) return `"${part}" isn't a predecessor. Use a row number, like 3, 3SS or 3FS+2 days.`

    const { rowNumber } = predecessor
    const predecessorId = taskStore.getIdByRowNumber(rowNumber)
    if (predecessorId === undefined) return `There is no row ${rowNumber}.`
    if (!controller.canConnect(predecessorId, taskId)) return `A link to row ${rowNumber} would make a circle.`
  }
}

/** Expects a text without errors. Links that are already there stay the same. */
export function setPredecessors(controller: GanttController, taskStore: TaskStore, taskId: TaskId, text: string): void {
  const current = getPredecessors(controller, taskStore, taskId)
  const currentTexts = current.map(toText)
  const next = splitText(text).flatMap((part) => parsePredecessor(part) ?? [])
  const nextByText = new Map(next.map((it) => [toText(it), it]))

  const removed = current.filter((it) => !nextByText.has(toText(it)))
  const added = [...nextByText].filter(([key]) => !currentTexts.includes(key)).map(([, it]) => it)

  controller.batch(() => {
    controller.removeDependencies(removed.map(({ id }) => id))
    controller.addDependencies(
      added.map(({ rowNumber, type, lag }) => ({
        predecessorId: taskStore.getIdByRowNumber(rowNumber)!,
        successorId: taskId,
        type,
        lag,
      }))
    )
  })
}

function getPredecessors(controller: GanttController, taskStore: TaskStore, taskId: TaskId) {
  return controller.getPredecessors(taskId).map(({ id, predecessorId, type, lag }) => ({
    id,
    rowNumber: taskStore.getRowNumber(predecessorId),
    type,
    lag: lag / MS_PER_DAY,
  }))
}

function splitText(text: string): readonly string[] {
  return text
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter((part) => part !== '')
}

function parsePredecessor(text: string): Predecessor | undefined {
  const match = PREDECESSOR.exec(text)
  if (!match) return undefined

  const [, rowNumber, type = 'FS', sign = '+', lag = '0'] = match
  return { rowNumber: Number(rowNumber), type: type.toUpperCase() as DependencyType, lag: Number(sign + lag) }
}

function toText({ rowNumber, type, lag }: Predecessor): string {
  const days = Number(lag.toFixed(2))
  if (days === 0) return type === 'FS' ? String(rowNumber) : `${rowNumber}${type}`
  return `${rowNumber}${type}${days > 0 ? '+' : ''}${days} ${Math.abs(days) === 1 ? 'day' : 'days'}`
}
