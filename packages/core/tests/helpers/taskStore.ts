import type { TaskStore } from '@/core'
import type { TaskId } from '@/types'

import { requireNotNull } from '@/utils/require.ts'

export function allTaskIds(store: TaskStore): ReadonlySet<TaskId> {
  return new Set(store.getTimings().keys())
}

export function visibleTaskIds(store: TaskStore): readonly TaskId[] {
  return Array.from({ length: store.visibleSize }, (_, index) => requireNotNull(store.getAt(index)))
}
