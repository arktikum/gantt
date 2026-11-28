import type { GanttController } from '@evergantt/core'
import { TaskStore } from '@evergantt/core'

import { useGanttContext } from '@/context/index.ts'

export function useGantt(): GanttController {
  const { controller } = useGanttContext()
  return controller
}

export function useTaskStore(): TaskStore {
  const { taskStore } = useGanttContext()
  return taskStore
}
