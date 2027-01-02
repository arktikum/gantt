import type { ITaskCategory, ITaskProperty } from '@arktikum/gantt-core'

import { IconButton, Menu, MenuSection } from '@arktikum/components-react'

import { FilterIcon } from '@/components/icons/FilterIcon.tsx'
import { useGanttContext } from '@/context/index.ts'

import type { TaskFilter } from './taskFilter.ts'

import { CheckMenuItem } from './CheckMenuItem.tsx'
import { getUsedValues, toggleValue } from './taskFilter.ts'

interface FilterMenuProps {
  filter: TaskFilter
  categories: readonly ITaskCategory[]
  properties: readonly ITaskProperty[]
  onChange: (filter: TaskFilter) => void
}

export function FilterMenu(props: FilterMenuProps) {
  const { controller } = useGanttContext()

  return (
    <Menu
      aria-label="Filter"
      renderTrigger={(triggerProps) => (
        <IconButton
          title="Filter"
          checked={controller.isFiltered}
          {...triggerProps}
        >
          <FilterIcon />
        </IconButton>
      )}
    >
      <FilterMenuItems {...props} />
    </Menu>
  )
}

/** Rendered only in the opened menu, because it looks for the values in all tasks */
function FilterMenuItems({ filter, categories, properties, onChange }: FilterMenuProps) {
  const { controller, taskStore } = useGanttContext()
  const textProperties = properties
    .filter((property) => property.type === 'text')
    .map(({ id, name }) => ({ id, name, values: getUsedValues(taskStore, id) }))
    .filter(({ values }) => values.length > 0)

  return (
    <>
      <MenuSection>
        {controller.isCriticalPathEnabled && (
          <CheckMenuItem
            checked={filter.isCritical === true}
            onClick={() => onChange({ ...filter, isCritical: !filter.isCritical })}
          >
            Critical
          </CheckMenuItem>
        )}
        <CheckMenuItem
          checked={filter.isNotFinished === true}
          onClick={() => onChange({ ...filter, isNotFinished: !filter.isNotFinished })}
        >
          Not finished
        </CheckMenuItem>
      </MenuSection>
      {categories.length > 0 && (
        <MenuSection title="Status">
          {categories.map(({ id, title }) => (
            <CheckMenuItem
              key={id}
              checked={filter.categoryIds?.includes(id) === true}
              onClick={() => onChange({ ...filter, categoryIds: toggleValue(filter.categoryIds, id) })}
            >
              {title}
            </CheckMenuItem>
          ))}
        </MenuSection>
      )}
      {textProperties.map(({ id, name, values }) => (
        <MenuSection
          key={id}
          title={name}
        >
          {values.map((value) => (
            <CheckMenuItem
              key={value}
              checked={filter.properties?.[id]?.includes(value) === true}
              onClick={() =>
                onChange({
                  ...filter,
                  properties: { ...filter.properties, [id]: toggleValue(filter.properties?.[id], value) },
                })
              }
            >
              {value}
            </CheckMenuItem>
          ))}
        </MenuSection>
      ))}
    </>
  )
}
