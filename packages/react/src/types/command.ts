import type { GanttController, TaskId, TaskStore } from '@arktikum/gantt-core'

export interface CommandContext {
  controller: GanttController
  taskStore: TaskStore
  /** The tasks to change, usually the selected ones */
  taskIds: readonly TaskId[]
}

export interface Command {
  name: string
  /** Modifiers in the order Ctrl, Meta, Alt, Shift and a value of `KeyboardEvent.key`, e.g. "Alt+Shift+ArrowRight" */
  shortcuts: readonly string[]
  isEnabled: (context: CommandContext) => boolean
  run: (context: CommandContext) => void
}
