import type { GanttController } from '@/controller/GanttController.ts'
import type { TaskStore } from '@/core/TaskStore.ts'
import type { ITaskProperty } from '@/types/index.ts'

import { MS_PER_DAY } from '@/utils/date.ts'

import type { ExportedTask } from './exportedTasks.ts'

import { createZip } from './createZip.ts'
import { getExportedTasks } from './exportedTasks.ts'

const COLUMNS = [
  { title: '#', width: 6 },
  { title: 'Name', width: 48 },
  { title: 'Start', width: 12 },
  { title: 'End', width: 12 },
  { title: 'Duration (days)', width: 16 },
  { title: 'Deadline', width: 12 },
  { title: 'Progress', width: 10 },
  { title: 'Predecessors', width: 20 },
]

const PROPERTY_WIDTH = 16

/** Excel doesn't group rows deeper */
const MAX_GROUP_LEVEL = 7
const MAX_INDENT = 15

/** Positions in `cellXfs` of the styles. Every indent of the names and every property has an own one. */
const STYLE = { default: 0, header: 1, date: 2, percent: 3, name: 4, property: 4 + MAX_INDENT + 1 }

/** Excel has own formats with smaller numbers */
const FIRST_CUSTOM_FORMAT = 164

/** 1 January 1970 in Excel, which counts days from the end of 1899 */
const UNIX_EPOCH_DAY = 25569

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const SPREADSHEET = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const RELATIONSHIPS = 'http://schemas.openxmlformats.org/package/2006/relationships'
const OFFICE_RELATIONSHIPS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const CONTENT_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml'

/** Creates an Excel workbook with a row for each task. Rows of subtasks are grouped under their summary. */
export function toXlsx(
  controller: GanttController,
  taskStore: TaskStore,
  properties: readonly ITaskProperty[] = []
): Uint8Array {
  return createZip({
    '[Content_Types].xml': CONTENT_TYPES,
    '_rels/.rels': createRelationships([['officeDocument', 'xl/workbook.xml']]),
    'xl/workbook.xml': WORKBOOK,
    'xl/_rels/workbook.xml.rels': createRelationships([
      ['worksheet', 'worksheets/sheet1.xml'],
      ['styles', 'styles.xml'],
    ]),
    'xl/styles.xml': createStyles(properties),
    'xl/worksheets/sheet1.xml': createSheet(getExportedTasks(controller, taskStore, properties), properties),
  })
}

function createSheet(tasks: readonly ExportedTask[], properties: readonly ITaskProperty[]): string {
  const groupLevel = tasks.reduce((max, { level }) => Math.max(max, getGroupLevel(level)), 0)
  const allColumns = [...COLUMNS, ...properties.map(({ name }) => ({ title: name, width: PROPERTY_WIDTH }))]
  const columns = allColumns.map(
    ({ width }, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`
  )
  const header = allColumns.map(({ title }) => createTextCell(title, STYLE.header))

  return `${XML}<worksheet xmlns="${SPREADSHEET}">
<sheetPr><outlinePr summaryBelow="0"/></sheetPr>
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="15" outlineLevelRow="${groupLevel}"/>
<cols>${columns.join('')}</cols>
<sheetData><row>${header.join('')}</row>${tasks.map(createRow).join('')}</sheetData>
</worksheet>`
}

function createRow(task: ExportedTask): string {
  const cells = [
    createNumberCell(task.rowNumber),
    createTextCell(task.name, STYLE.name + Math.min(task.level, MAX_INDENT)),
    createNumberCell(task.start && toExcelDay(task.start), STYLE.date),
    createNumberCell(task.end && toExcelDay(task.end), STYLE.date),
    createNumberCell(task.duration),
    createNumberCell(task.deadline && toExcelDay(task.deadline), STYLE.date),
    createNumberCell(task.progress === undefined ? undefined : task.progress / 100, STYLE.percent),
    createTextCell(task.predecessors),
    ...task.propertyValues.map((value, index) =>
      typeof value === 'string' ? createTextCell(value) : createNumberCell(value, STYLE.property + index)
    ),
  ]
  return `<row outlineLevel="${getGroupLevel(task.level)}">${cells.join('')}</row>`
}

function createNumberCell(value: number | undefined, style = STYLE.default): string {
  return value === undefined ? '<c/>' : `<c s="${style}"><v>${value}</v></c>`
}

function createTextCell(text: string, style = STYLE.default): string {
  if (text === '') return '<c/>'
  return `<c s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(text)}</t></is></c>`
}

function getGroupLevel(level: number): number {
  return Math.min(level, MAX_GROUP_LEVEL)
}

function toExcelDay(date: Date): number {
  return Math.floor(date.getTime() / MS_PER_DAY) + UNIX_EPOCH_DAY
}

function escapeXml(text: string): string {
  return (
    text
      // XML can't have control characters, except for tabs and new lines
      .replace(/[^\P{Cc}\t\n\r]/gu, '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
  )
}

function createStyles(properties: readonly ITaskProperty[]): string {
  const indents = Array.from(
    { length: MAX_INDENT + 1 },
    (_, indent) => `<xf applyAlignment="1"><alignment horizontal="left" indent="${indent}"/></xf>`
  )
  const propertyFormats = properties.map(
    (property, index) => `<numFmt numFmtId="${FIRST_CUSTOM_FORMAT + index}" formatCode="${getNumberFormat(property)}"/>`
  )
  const propertyStyles = properties.map((_, index) => createFormatStyle(FIRST_CUSTOM_FORMAT + index))
  // 14 is a date in the format of the user's country, 9 is a percentage without decimals
  const styles = [
    '<xf/>',
    '<xf fontId="1" applyFont="1"/>',
    createFormatStyle(14),
    createFormatStyle(9),
    ...indents,
    ...propertyStyles,
  ]

  // The list isn't allowed to be empty
  const numberFormats =
    properties.length > 0 ? `<numFmts count="${properties.length}">${propertyFormats.join('')}</numFmts>` : ''

  return `${XML}<styleSheet xmlns="${SPREADSHEET}">${numberFormats}
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="1"><border/></borders>
<cellStyleXfs count="1"><xf/></cellStyleXfs>
<cellXfs count="${styles.length}">${styles.join('')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`
}

function getNumberFormat(property: ITaskProperty): string {
  return property.type === 'number' && property.currency
    ? `#,##0.00 &quot;${escapeXml(property.currency)}&quot;`
    : 'General'
}

function createFormatStyle(numberFormat: number): string {
  return `<xf numFmtId="${numberFormat}" applyNumberFormat="1"/>`
}

function createRelationships(targets: readonly (readonly [type: string, target: string])[]): string {
  const items = targets.map(
    ([type, target], index) =>
      `<Relationship Id="rId${index + 1}" Type="${OFFICE_RELATIONSHIPS}/${type}" Target="${target}"/>`
  )
  return `${XML}<Relationships xmlns="${RELATIONSHIPS}">${items.join('')}</Relationships>`
}

const WORKBOOK = `${XML}<workbook xmlns="${SPREADSHEET}" xmlns:r="${OFFICE_RELATIONSHIPS}">
<sheets><sheet name="Tasks" sheetId="1" r:id="rId1"/></sheets>
</workbook>`

const CONTENT_TYPES = `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="${CONTENT_TYPE}.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="${CONTENT_TYPE}.worksheet+xml"/>
<Override PartName="/xl/styles.xml" ContentType="${CONTENT_TYPE}.styles+xml"/>
</Types>`
