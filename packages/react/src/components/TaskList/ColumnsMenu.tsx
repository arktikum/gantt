import { IconButton, Menu, MenuItem } from '@arktikum/components-react'

import { CheckIcon } from '@/components/icons/CheckIcon.tsx'
import { ColumnsIcon } from '@/components/icons/ColumnsIcon.tsx'

import type { TaskListColumn } from './columns.ts'

import { COLUMNS } from './columns.ts'
import styles from './ColumnsMenu.module.css'

const ALL_COLUMNS = Object.keys(COLUMNS) as TaskListColumn[]

interface ColumnsMenuProps {
  columns: readonly TaskListColumn[]
  onChange: (columns: TaskListColumn[]) => void
}

export function ColumnsMenu({ columns, onChange }: ColumnsMenuProps) {
  const toggle = (column: TaskListColumn) =>
    onChange(ALL_COLUMNS.filter((it) => columns.includes(it) !== (it === column)))

  return (
    <Menu
      aria-label="Columns"
      renderTrigger={(props) => (
        <IconButton
          title="Columns"
          {...props}
        >
          <ColumnsIcon />
        </IconButton>
      )}
    >
      {ALL_COLUMNS.map((column) => (
        <MenuItem
          key={column}
          icon={
            <CheckIcon
              className={columns.includes(column) ? undefined : styles.hidden}
              role="img"
              aria-label="Shown"
            />
          }
          onClick={() => toggle(column)}
        >
          {COLUMNS[column].name}
        </MenuItem>
      ))}
    </Menu>
  )
}
