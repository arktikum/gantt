import { IconButton, Menu } from '@arktikum/components-react'

import { FormatIcon } from '@/components/icons/FormatIcon.tsx'

import type { TaskListDateFormat } from './dateFormats.ts'

import { CheckMenuItem } from './CheckMenuItem.tsx'
import { DATE_FORMATS } from './dateFormats.ts'

const ALL_FORMATS = Object.keys(DATE_FORMATS) as TaskListDateFormat[]

interface FormatMenuProps {
  dateFormat: TaskListDateFormat
  onChange: (dateFormat: TaskListDateFormat) => void
}

export function FormatMenu({ dateFormat, onChange }: FormatMenuProps) {
  return (
    <Menu
      aria-label="Format"
      renderTrigger={(props) => (
        <IconButton
          title="Format"
          {...props}
        >
          <FormatIcon />
        </IconButton>
      )}
    >
      {ALL_FORMATS.map((format) => (
        <CheckMenuItem
          key={format}
          checked={format === dateFormat}
          onClick={() => onChange(format)}
        >
          {DATE_FORMATS[format].name}
        </CheckMenuItem>
      ))}
    </Menu>
  )
}
