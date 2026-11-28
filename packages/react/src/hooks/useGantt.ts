import type { GanttController } from '@arktikum/evergantt-core'
import { TaskStore } from '@arktikum/evergantt-core'

import { useGanttContext } from '@/context/index.ts'

export function useGantt(): GanttController {
  const { controller } = useGanttContext()
  return controller
}

export function useTaskStore(): TaskStore {
  const { taskStore } = useGanttContext()
  return taskStore
}
