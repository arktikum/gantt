import type { TaskId } from '@arktikum/gantt-core'

import { EditIcon, MenuItem, TrashIcon } from '@arktikum/components-react'

import { IndentIcon } from '@/components/icons/IndentIcon.tsx'
import { OutdentIcon } from '@/components/icons/OutdentIcon.tsx'

export interface TaskActions {
  edit: (taskId: TaskId) => void
  indent: (taskId: TaskId) => void
  outdent: (taskId: TaskId) => void
  remove: (taskId: TaskId) => void
}

interface TaskMenuItemsProps {
  taskId: TaskId
  actions: TaskActions
  canIndent: boolean
  canOutdent: boolean
}

export function TaskMenuItems({ taskId, actions, canIndent, canOutdent }: TaskMenuItemsProps) {
  return (
    <>
      <MenuItem
        icon={<EditIcon />}
        onClick={() => actions.edit(taskId)}
      >
        Edit
      </MenuItem>
      <MenuItem
        icon={<IndentIcon />}
        title="Alt+Shift+→"
        disabled={!canIndent}
        onClick={() => actions.indent(taskId)}
      >
        Indent
      </MenuItem>
      <MenuItem
        icon={<OutdentIcon />}
        title="Alt+Shift+←"
        disabled={!canOutdent}
        onClick={() => actions.outdent(taskId)}
      >
        Outdent
      </MenuItem>
      <MenuItem
        icon={<TrashIcon />}
        onClick={() => actions.remove(taskId)}
      >
        Remove
      </MenuItem>
    </>
  )
}
