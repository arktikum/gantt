import type { ITaskCategory, ITaskProperty } from '@arktikum/gantt-core'
import type { Key } from 'react'

import { CloseIcon, FilterIcon, IconButton, Menu, MenuItem, MenuSection, SubMenu } from '@arktikum/components-react'
import { useMemo } from 'react'

import type { TaskGrouping } from '@/hooks/index.ts'

import { useGanttContext } from '@/context/index.ts'

import type { TaskFilter } from './taskFilter.ts'

import { CheckMark } from './CheckMark.tsx'
import { CheckMenuItem } from './CheckMenuItem.tsx'
import { getUsedValues, toggleValue } from './taskFilter.ts'

const WEEKS = [1, 2, 3] as const

interface FilterMenuProps {
  filter: TaskFilter
  categories: readonly ITaskCategory[]
  properties: readonly ITaskProperty[]
  onChange: (filter: TaskFilter) => void
  groupBy: TaskGrouping | null
  onGroupByChange?: (groupBy: TaskGrouping | null) => void
}

export function FilterMenu(props: FilterMenuProps) {
  const { controller } = useGanttContext()

  return (
    <Menu
      aria-label="Filter"
      renderTrigger={(triggerProps) => (
        <IconButton
          title="Filter"
          {...triggerProps}
        >
          <FilterIcon active={controller.isFiltered} />
        </IconButton>
      )}
    >
      <FilterMenuItems {...props} />
    </Menu>
  )
}

/** Rendered only in the opened menu, because it looks for the values in all tasks */
function FilterMenuItems({ filter, categories, properties, onChange, groupBy, onGroupByChange }: FilterMenuProps) {
  const { controller, taskStore } = useGanttContext()
  const usedProperties = useMemo(
    () =>
      properties
        .filter(({ type }) => type !== 'number')
        .map((property) => ({ ...property, values: getUsedValues(taskStore, property) }))
        .filter(({ values }) => values.length > 0),
    [properties, taskStore]
  )

  const renderItem = (key: Key, name: string, checked: boolean | undefined, change: TaskFilter) => (
    <CheckMenuItem
      key={key}
      keepOpen
      checked={checked === true}
      onClick={() => onChange({ ...filter, ...change })}
    >
      {name}
    </CheckMenuItem>
  )

  const renderWeeks = (weeks: number) => {
    const isChecked = filter.nextWeeks === weeks
    const name = weeks === 1 ? 'Next 1 week' : `Next ${weeks} weeks`
    return renderItem(weeks, name, isChecked, { nextWeeks: isChecked ? undefined : weeks })
  }

  const renderValue = (propertyId: string, value: string) => {
    const values = filter.properties?.[propertyId]
    const properties = { ...filter.properties, [propertyId]: toggleValue(values, value) }
    return renderItem(value, value, values?.includes(value), { properties })
  }

  const renderGrouping = (name: string, value: TaskGrouping | null) => (
    <CheckMenuItem
      key={value}
      checked={groupBy === value}
      onClick={() => onGroupByChange?.(value)}
    >
      {name}
    </CheckMenuItem>
  )

  const handleClear = () => {
    onChange({})
    onGroupByChange?.(null)
  }

  const hasFields = categories.length + usedProperties.length > 0

  return (
    <>
      <MenuSection>
        {controller.isCriticalPathEnabled &&
          renderItem('critical', 'Critical', filter.isCritical, { isCritical: !filter.isCritical })}
        {renderItem('notFinished', 'Not finished', filter.isNotFinished, { isNotFinished: !filter.isNotFinished })}
        {renderItem('late', 'Late', filter.isLate, { isLate: !filter.isLate })}
        {renderItem('missesDeadline', 'Missed deadline', filter.missesDeadline, {
          missesDeadline: !filter.missesDeadline,
        })}
      </MenuSection>
      <MenuSection>
        <SubMenu
          label="Time"
          icon={<CheckMark checked={filter.nextWeeks !== undefined} />}
        >
          {WEEKS.map(renderWeeks)}
        </SubMenu>
        {categories.length > 0 && (
          <SubMenu
            label="Status"
            icon={<CheckMark checked={!!filter.categoryIds?.length} />}
          >
            {categories.map(({ id, title }) =>
              renderItem(id, title, filter.categoryIds?.includes(id), {
                categoryIds: toggleValue(filter.categoryIds, id),
              })
            )}
          </SubMenu>
        )}
        {usedProperties.map(({ id, name, values }) => (
          <SubMenu
            key={id}
            label={name}
            icon={<CheckMark checked={!!filter.properties?.[id]?.length} />}
          >
            {values.map((value) => renderValue(id, value))}
          </SubMenu>
        ))}
      </MenuSection>
      {hasFields && onGroupByChange && (
        <MenuSection>
          <SubMenu
            label="Group by"
            icon={<CheckMark checked={groupBy !== null} />}
          >
            {renderGrouping('None', null)}
            {categories.length > 0 && renderGrouping('Status', 'status')}
            {usedProperties.map(({ id, name }) => renderGrouping(name, `property:${id}`))}
          </SubMenu>
        </MenuSection>
      )}
      <MenuSection>
        <MenuItem
          icon={<CloseIcon />}
          disabled={!controller.isFiltered && groupBy === null}
          onClick={handleClear}
        >
          Clear
        </MenuItem>
      </MenuSection>
    </>
  )
}
