import type { ITaskProperty } from '@arktikum/gantt-core'

import { IconButton, Menu, MenuSection } from '@arktikum/components-react'

import { ColumnsIcon } from '@/components/icons/ColumnsIcon.tsx'

import type { TaskListColumn } from './columns.ts'

import { CheckMenuItem } from './CheckMenuItem.tsx'
import { getBaselineColumns, getColumnConfig, getPropertyColumns, PLAN_COLUMNS } from './columns.ts'

interface ColumnsMenuProps {
  columns: readonly TaskListColumn[]
  properties: readonly ITaskProperty[]
  /** Adds the columns that compare the plan with its baseline */
  hasBaseline: boolean
  onChange: (columns: TaskListColumn[]) => void
}

export function ColumnsMenu({ columns, properties, hasBaseline, onChange }: ColumnsMenuProps) {
  const propertyColumns = getPropertyColumns(properties)
  const baselineColumns = getBaselineColumns(properties)
  const allColumns = [...PLAN_COLUMNS, ...propertyColumns, ...baselineColumns]

  const toggle = (column: TaskListColumn) =>
    onChange(allColumns.filter((it) => columns.includes(it) !== (it === column)))

  const renderItem = (column: TaskListColumn) => (
    <CheckMenuItem
      key={column}
      checked={columns.includes(column)}
      onClick={() => toggle(column)}
    >
      {getColumnConfig(column, properties).name}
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
      {properties.length > 0 && <MenuSection title="Properties">{propertyColumns.map(renderItem)}</MenuSection>}
      {hasBaseline && <MenuSection title="Baseline">{baselineColumns.map(renderItem)}</MenuSection>}
    </Menu>
  )
}
