import type { ListDropPosition } from '@arktikum/components-react'
import type { ITaskPosition, TaskId, TaskStore, TaskType } from '@arktikum/gantt-core'

const SUMMARY_EDGE = 0.25

/** `offset` is the position of the pointer in the row, from 0 at the top to 1 at the bottom */
export function getDropPosition(type: TaskType, offset: number): ListDropPosition {
  if (type === 'summary' && offset >= SUMMARY_EDGE && offset <= 1 - SUMMARY_EDGE) return 'inside'
  return offset < 0.5 ? 'before' : 'after'
}

export function getDroppedTaskPosition(
  taskStore: TaskStore,
  targetId: TaskId,
  dropPosition: ListDropPosition
): ITaskPosition | undefined {
  const target = taskStore.getPosition(targetId)
  if (!target) return undefined

  switch (dropPosition) {
    case 'before':
      return target
    case 'after':
      return { parentId: target.parentId, afterId: targetId }
    case 'inside':
      return { parentId: targetId, afterId: taskStore.getChildren(targetId).at(-1) ?? null }
  }
}
