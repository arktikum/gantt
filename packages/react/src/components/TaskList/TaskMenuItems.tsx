import type { TaskId } from '@arktikum/gantt-core'

import { EditIcon, MenuItem, MenuSection, TrashIcon } from '@arktikum/components-react'

import type { Command } from '@/types/command.ts'

import { indentCommand, outdentCommand } from '@/commands/commands.ts'
import { getShortcutLabel } from '@/commands/shortcuts.ts'
import { IndentIcon } from '@/components/icons/IndentIcon.tsx'
import { OutdentIcon } from '@/components/icons/OutdentIcon.tsx'
import { useGanttContext } from '@/context/index.ts'

interface TaskMenuItemsProps {
  taskId: TaskId
  onEdit: (taskId: TaskId) => void
}

export function TaskMenuItems({ taskId, onEdit }: TaskMenuItemsProps) {
  const { controller, taskStore } = useGanttContext()
  const selectedIds = controller.getSelectedTaskIds()
  const context = { controller, taskStore, taskIds: selectedIds.has(taskId) ? [...selectedIds] : [taskId] }

  const getCommandProps = ({ name, shortcuts, isEnabled, run }: Command) => ({
    children: name,
    shortcut: shortcuts[0] && getShortcutLabel(shortcuts[0]),
    disabled: !isEnabled(context),
    onClick: () => run(context),
  })

  return (
    <>
      <MenuSection>
        <MenuItem
          icon={<EditIcon />}
          onClick={() => onEdit(taskId)}
        >
          Edit
        </MenuItem>
      </MenuSection>
      <MenuSection>
        <MenuItem
          icon={<IndentIcon />}
          {...getCommandProps(indentCommand)}
        />
        <MenuItem
          icon={<OutdentIcon />}
          {...getCommandProps(outdentCommand)}
        />
      </MenuSection>
      <MenuSection>
        <MenuItem
          icon={<TrashIcon />}
          onClick={() => controller.removeTask(taskId)}
        >
          Remove
        </MenuItem>
      </MenuSection>
    </>
  )
}
