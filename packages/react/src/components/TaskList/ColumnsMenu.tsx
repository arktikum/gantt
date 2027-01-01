import { IconButton, Menu, MenuSection } from '@arktikum/components-react'

import { ColumnsIcon } from '@/components/icons/ColumnsIcon.tsx'

import type { TaskListColumn } from './columns.ts'

import { CheckMenuItem } from './CheckMenuItem.tsx'
import { COLUMNS, isBaselineColumn } from './columns.ts'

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
    <CheckMenuItem
      key={column}
      checked={columns.includes(column)}
      onClick={() => toggle(column)}
    >
      {COLUMNS[column].name}
    </CheckMenuItem>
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
