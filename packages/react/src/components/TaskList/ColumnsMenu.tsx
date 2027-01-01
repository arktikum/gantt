import type { ITaskProperty } from '@arktikum/gantt-core'

import { EditIcon, IconButton, Menu, MenuItem, MenuSection } from '@arktikum/components-react'
import { useState } from 'react'

import { ColumnsIcon } from '@/components/icons/ColumnsIcon.tsx'
import { PropertiesDialog } from '@/components/PropertiesDialog/index.ts'

import type { TaskListColumn } from './columns.ts'

import { CheckMenuItem } from './CheckMenuItem.tsx'
import { getAllColumns, getBaselineColumns, getColumnConfig, getPropertyColumns, PLAN_COLUMNS } from './columns.ts'

interface ColumnsMenuProps {
  columns: readonly TaskListColumn[]
  properties: readonly ITaskProperty[]
  /** Adds the columns that compare the plan with its baseline */
  hasBaseline: boolean
  onChange: (columns: TaskListColumn[]) => void
  /** Adds an item that opens a dialog with the properties */
  onPropertiesChange?: (properties: ITaskProperty[]) => void
}

export function ColumnsMenu({ columns, properties, hasBaseline, onChange, onPropertiesChange }: ColumnsMenuProps) {
  const [isEditingProperties, setIsEditingProperties] = useState(false)
  const propertyColumns = getPropertyColumns(properties)
  const baselineColumns = getBaselineColumns(properties)

  const toggle = (column: TaskListColumn) =>
    onChange(getAllColumns(properties).filter((it) => columns.includes(it) !== (it === column)))

  const handlePropertiesChange = (newProperties: ITaskProperty[]) => {
    onPropertiesChange?.(newProperties)

    // The user expects to see a new property
    const added = getPropertyColumns(newProperties).filter((it) => !propertyColumns.includes(it))
    if (added.length > 0) {
      onChange(getAllColumns(newProperties).filter((it) => columns.includes(it) || added.includes(it)))
    }
  }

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
    <>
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
        {onPropertiesChange && (
          <MenuSection>
            <MenuItem
              icon={<EditIcon />}
              onClick={() => setIsEditingProperties(true)}
            >
              Edit properties…
            </MenuItem>
          </MenuSection>
        )}
      </Menu>
      {isEditingProperties && (
        <PropertiesDialog
          properties={properties}
          onChange={handlePropertiesChange}
          onClose={() => setIsEditingProperties(false)}
        />
      )}
    </>
  )
}
