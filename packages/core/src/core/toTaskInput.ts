import type { ITaskInput, Task } from '@/types/index.ts'

export function toTaskInput(task: Task): ITaskInput {
  return task.type === 'milestone' ? { ...task, startDate: task.date } : { ...task }
}
