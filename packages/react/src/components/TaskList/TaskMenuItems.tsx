import type { TaskId } from '@arktikum/gantt-core'

import { EditIcon, MenuItem, MenuSection, TrashIcon } from '@arktikum/components-react'

import type { Command } from '@/types/command.ts'

import {
  areInPlace,
  indentCommand,
  keepInPlaceCommand,
  moveDownCommand,
  moveUpCommand,
  outdentCommand,
} from '@/commands/commands.ts'
import { getShortcutLabel } from '@/commands/shortcuts.ts'
import { CheckIcon } from '@/components/icons/CheckIcon.tsx'
import { IndentIcon } from '@/components/icons/IndentIcon.tsx'
import { MoveDownIcon } from '@/components/icons/MoveDownIcon.tsx'
import { MoveUpIcon } from '@/components/icons/MoveUpIcon.tsx'
import { OutdentIcon } from '@/components/icons/OutdentIcon.tsx'
import { useGanttContext } from '@/context/index.ts'
import { useErrorToast } from '@/hooks/useErrorToast.ts'

interface TaskMenuItemsProps {
  taskId: TaskId
  onEdit: (taskId: TaskId) => void
  /** The row with the menu may be moved or removed, and the focus would be lost */
  focusList?: () => void
}

export function TaskMenuItems({ taskId, onEdit, focusList }: TaskMenuItemsProps) {
  const { controller, taskStore, autoScheduling } = useGanttContext()
  const withErrorToast = useErrorToast()
  const selectedIds = controller.getSelectedTaskIds()
  const context = { controller, taskStore, taskIds: selectedIds.has(taskId) ? [...selectedIds] : [taskId] }

  const getCommandProps = ({ name, shortcuts, isEnabled, run }: Command) => ({
    children: name,
    shortcut: shortcuts[0] && getShortcutLabel(shortcuts[0]),
    disabled: !isEnabled(context),
    onClick: () => {
      focusList?.()
      withErrorToast(() => run(context))
    },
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
        {autoScheduling && (
          <MenuItem
            icon={
              <CheckIcon
                visibility={areInPlace(taskStore, context.taskIds) ? undefined : 'hidden'}
                role="img"
                aria-label="On"
              />
            }
            {...getCommandProps(keepInPlaceCommand)}
          />
        )}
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
        <MenuItem
          icon={<MoveUpIcon />}
          {...getCommandProps(moveUpCommand)}
        />
        <MenuItem
          icon={<MoveDownIcon />}
          {...getCommandProps(moveDownCommand)}
        />
      </MenuSection>
      <MenuSection>
        <MenuItem
          icon={<TrashIcon />}
          onClick={() => {
            focusList?.()
            controller.removeTask(taskId)
          }}
        >
          Remove
        </MenuItem>
      </MenuSection>
    </>
  )
}
