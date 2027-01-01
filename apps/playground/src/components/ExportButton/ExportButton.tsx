import type { GanttController, ITaskProperty, TaskStore } from '@arktikum/gantt-core'

import { Button, Menu, MenuItem } from '@arktikum/components-react'
import { toCsv, toXlsx } from '@arktikum/gantt-core'
import { writeProjectXml } from '@arktikum/ms-project-file'

import type { ProjectCalendar } from '@/data/workingTime.ts'

import { toMsProject } from '@/data/toMsProject.ts'

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

interface ExportButtonProps {
  controller: GanttController
  taskStore: TaskStore
  baselineStores: readonly TaskStore[]
  projectCalendar: ProjectCalendar
  properties: readonly ITaskProperty[]
  /** Without an extension */
  fileName: string
}

export function ExportButton({
  controller,
  taskStore,
  baselineStores,
  projectCalendar,
  properties,
  fileName,
}: ExportButtonProps) {
  const getProjectXml = () =>
    writeProjectXml(toMsProject(controller, taskStore, baselineStores, projectCalendar, fileName))

  return (
    <Menu
      aria-label="Export"
      renderTrigger={(props) => (
        <Button
          title="Export the tasks"
          {...props}
        >
          Export
        </Button>
      )}
    >
      <MenuItem onClick={() => download(toXlsx(controller, taskStore, properties), XLSX_TYPE, `${fileName}.xlsx`)}>
        Excel (.xlsx)
      </MenuItem>
      <MenuItem onClick={() => download(toCsv(controller, taskStore, properties), 'text/csv', `${fileName}.csv`)}>
        CSV
      </MenuItem>
      <MenuItem onClick={() => download(getProjectXml(), 'application/xml', `${fileName}.xml`)}>
        Microsoft Project (.xml)
      </MenuItem>
    </Menu>
  )
}

function download(content: BlobPart, type: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
