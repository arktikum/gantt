import type { TaskId } from '@arktikum/gantt-core'

import { EditIcon, MenuItem, MenuSection, TrashIcon } from '@arktikum/components-react'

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
  const modifiers = navigator.platform.startsWith('Mac') ? '⌥⇧' : 'Alt+Shift+'

  return (
    <>
      <MenuSection>
        <MenuItem
          icon={<EditIcon />}
          onClick={() => actions.edit(taskId)}
        >
          Edit
        </MenuItem>
      </MenuSection>
      <MenuSection>
        <MenuItem
          icon={<IndentIcon />}
          shortcut={`${modifiers}→`}
          disabled={!canIndent}
          onClick={() => actions.indent(taskId)}
        >
          Indent
        </MenuItem>
        <MenuItem
          icon={<OutdentIcon />}
          shortcut={`${modifiers}←`}
          disabled={!canOutdent}
          onClick={() => actions.outdent(taskId)}
        >
          Outdent
        </MenuItem>
      </MenuSection>
      <MenuSection>
        <MenuItem
          icon={<TrashIcon />}
          onClick={() => actions.remove(taskId)}
        >
          Remove
        </MenuItem>
      </MenuSection>
    </>
  )
}
