import { IconButton, Menu, MenuItem, MenuSection } from '@arktikum/components-react'

import { CheckIcon } from '@/components/icons/CheckIcon.tsx'
import { ColumnsIcon } from '@/components/icons/ColumnsIcon.tsx'

import type { TaskListColumn } from './columns.ts'

import { COLUMNS, isBaselineColumn } from './columns.ts'
import styles from './ColumnsMenu.module.css'

const ALL_COLUMNS = Object.keys(COLUMNS) as TaskListColumn[]
const PLAN_COLUMNS = ALL_COLUMNS.filter((column) => !isBaselineColumn(column))
const BASELINE_COLUMNS = ALL_COLUMNS.filter(isBaselineColumn)

interface ColumnsMenuProps {
  columns: readonly TaskListColumn[]
  /** Adds the columns that compare the plan with its baseline */
  hasBaseline: boolean
  onChange: (columns: TaskListColumn[]) => void
}

export function ColumnsMenu({ columns, hasBaseline, onChange }: ColumnsMenuProps) {
  const toggle = (column: TaskListColumn) =>
    onChange(ALL_COLUMNS.filter((it) => columns.includes(it) !== (it === column)))

  const renderItem = (column: TaskListColumn) => (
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
  )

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
      <MenuSection>{PLAN_COLUMNS.map(renderItem)}</MenuSection>
      {hasBaseline && <MenuSection title="Baseline">{BASELINE_COLUMNS.map(renderItem)}</MenuSection>}
    </Menu>
  )
}
