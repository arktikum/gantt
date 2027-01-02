import type { CriticalPathScope, GanttController, TaskStore } from '@arktikum/gantt-core'
import type { ReactNode } from 'react'

import { createGantt, DependencyGraph } from '@arktikum/gantt-core'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

import type { TaskListProps } from '@/components/TaskList/index.ts'

import { Gantt } from '@/components/Gantt/index.ts'
import { getColumnsWidth, getShownColumns } from '@/components/TaskList/columns.ts'
import { getDependencyInputs } from '@/getDependencyInputs.ts'

import type { PrintPageOptions } from './pages.ts'

import {
  countPrintPages,
  fitTimeline,
  getContentSize,
  getPaperSize,
  getPrintedDates,
  getRowsPerPage,
  HEADER_HEIGHT,
} from './pages.ts'
import { PrintedPage } from './PrintedPage.tsx'

export interface PrintOptions extends PrintPageOptions {
  /** Shown at the bottom of the pages */
  title?: string
  /** By default, the pages show the dates of the visible tasks */
  startDate?: Date
  endDate?: Date
  /** The same as in the task list on the screen */
  taskList?: Pick<TaskListProps, 'baselineStore' | 'categories' | 'columns' | 'dateFormat' | 'properties'>
  /** The same as in the chart on the screen. By default, the grid, the bars and the links. */
  layers?: ReactNode
  /** The same as in the controller, `'project'` by default */
  criticalPathScope?: CriticalPathScope
}

const DEFAULT_LAYERS = (
  <>
    <Gantt.Grid />
    <Gantt.TaskBars />
    <Gantt.Dependencies />
  </>
)

const INDENT = 20
/** The arrow, the icon and the paddings of a row */
const ROW_CONTROLS_WIDTH = 90
const MAX_LIST_SHARE = 0.6

/**
 * Opens the print window of the browser, where the user can also save a PDF.
 * The pages show the visible tasks, so collapsed groups and the filter have an effect.
 */
export async function printGantt(
  controller: GanttController,
  taskStore: TaskStore,
  options: PrintOptions = {}
): Promise<void> {
  // Without the theme and the layout of the app
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position: fixed; left: -200vw; width: 100vw; height: 100vh; border: 0'
  document.body.append(frame)
  const frameDocument = frame.contentDocument!
  const frameWindow = frame.contentWindow!
  await copyStyles(frameDocument, options)

  const container = frameDocument.createElement('div')
  frameDocument.body.append(container)
  const root = createRoot(container)
  flushSync(() => root.render(renderPages(controller, taskStore, options, getFont(frameDocument))))
  // The charts measure their size
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

  const pages = copyWithoutScroll(container)
  root.unmount()
  container.replaceWith(pages)

  frameWindow.addEventListener('afterprint', () => frame.remove())
  frameWindow.focus()
  frameWindow.print()
}

/** Firefox loses the scroll positions when it prints, so the content is moved instead */
function copyWithoutScroll(container: HTMLElement): Node {
  const copy = container.cloneNode(true) as HTMLElement
  const scrolled = container.querySelectorAll('.ark-scrollbar')
  copy.querySelectorAll('.ark-scrollbar').forEach((element, index) => {
    for (const child of element.children) {
      ;(child as HTMLElement).style.translate = `0 ${-scrolled[index]!.scrollTop}px`
    }
  })
  return copy
}

function renderPages(
  controller: GanttController,
  taskStore: TaskStore,
  options: PrintOptions,
  font: string
): ReactNode {
  const { title, taskList = {}, layers = DEFAULT_LAYERS, criticalPathScope } = options
  const { columns, dateFormat = 'short', properties = [], baselineStore } = taskList
  const pageWidth = getContentSize(options).width
  const shownColumns = getShownColumns(columns, properties, baselineStore !== undefined)
  const listWidth = Math.min(
    getNamesWidth(taskStore, font) + getColumnsWidth(shownColumns, dateFormat, properties),
    pageWidth * MAX_LIST_SHARE
  )
  const width = pageWidth - listWidth
  const rowHeight = controller.getRowHeight()
  const rowsPerPage = getRowsPerPage(controller, options)
  const pageCount = countPrintPages(controller, taskStore, options)

  const dates = getPrintedDates(taskStore)
  const { startDate = dates.startDate, endDate = dates.endDate } = options
  const timeline = fitTimeline({ ...controller.getTimelineConfig(), startDate, endDate }, width)
  const dependencyGraph = new DependencyGraph()
  dependencyGraph.addMany(getDependencyInputs(controller, taskStore))

  return Array.from({ length: pageCount }, (_, index) => {
    const pageController = createGantt({
      taskStore,
      dependencyGraph,
      timeline,
      virtualization: { rowHeight, overscan: 0 },
      criticalPath: { enabled: controller.isCriticalPathEnabled, scope: criticalPathScope ?? 'project' },
    })
    const firstRow = index * rowsPerPage
    const height = Math.min(rowsPerPage, taskStore.visibleSize - firstRow) * rowHeight
    pageController.setViewport({ x: 0, y: firstRow * rowHeight, width, height })

    return (
      <PrintedPage
        key={index}
        controller={pageController}
        taskStore={taskStore}
        paper={options}
        height={HEADER_HEIGHT + height}
        taskList={{ ...taskList, width: listWidth, minWidth: listWidth, maxWidth: listWidth }}
        layers={layers}
        title={title}
        pageNumber={`Page ${index + 1} of ${pageCount}`}
      />
    )
  })
}

async function copyStyles(target: Document, options: PrintOptions): Promise<void> {
  const copies = [...document.querySelectorAll('style, link[rel="stylesheet"]')].map((it) => it.cloneNode(true))
  const loadedLinks = copies
    .filter((it) => it instanceof HTMLLinkElement)
    .map((link) => new Promise((resolve) => (link.onload = link.onerror = resolve)))

  const { width, height } = getPaperSize(options)
  const style = document.createElement('style')
  style.textContent = `
    @page { size: ${width}mm ${height}mm; margin: 0 }
    html, body { width: auto !important; height: auto !important; margin: 0; overflow: visible !important }
  `
  target.head.append(...copies, style)
  if (options.title) target.title = options.title
  await Promise.all(loadedLinks)
  await target.fonts.ready
}

function getFont(target: Document): string {
  const element = target.createElement('div')
  element.className = 'evg-gantt'
  target.body.append(element)
  const style = getComputedStyle(element)
  const font = `${style.getPropertyValue('--gantt-font-size')} ${style.getPropertyValue('--gantt-font-family')}`
  element.remove()
  return font
}

function getNamesWidth(taskStore: TaskStore, font: string): number {
  const context = document.createElement('canvas').getContext('2d')!
  context.font = font
  let width = 0
  for (let index = 0; index < taskStore.visibleSize; index++) {
    const id = taskStore.getAt(index)!
    width = Math.max(width, taskStore.getLevel(id) * INDENT + context.measureText(taskStore.get(id)!.name).width)
  }
  return Math.ceil(width) + ROW_CONTROLS_WIDTH
}
