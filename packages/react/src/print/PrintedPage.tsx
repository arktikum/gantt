import type { GanttController, TaskStore } from '@arktikum/gantt-core'
import type { ReactNode } from 'react'

import type { TaskListProps } from '@/components/TaskList/index.ts'

import { Gantt } from '@/components/Gantt/index.ts'

import type { PrintPageOptions } from './pages.ts'

import { getContentSize, getPaperSize, MARGIN_MM, SCALE } from './pages.ts'
import styles from './PrintedPage.module.css'

interface PrintedPageProps {
  /** Shows the rows of this page */
  controller: GanttController
  taskStore: TaskStore
  paper: PrintPageOptions
  height: number
  taskList: TaskListProps
  layers: ReactNode
  title?: string
  pageNumber: string
}

export function PrintedPage({
  controller,
  taskStore,
  paper,
  height,
  taskList,
  layers,
  title,
  pageNumber,
}: PrintedPageProps) {
  const size = getPaperSize(paper)
  const margin = `${MARGIN_MM}mm`

  return (
    <div
      className={styles.page}
      style={{ width: `${size.width}mm`, height: `${size.height}mm`, padding: margin }}
    >
      <div
        className={styles.content}
        style={{ width: getContentSize(paper).width, height, transform: `scale(${SCALE})` }}
      >
        <Gantt
          controller={controller}
          taskStore={taskStore}
          editable={false}
          taskListCollapsible={false}
        >
          <Gantt.Container>
            <Gantt.TaskList {...taskList} />
            <Gantt.Chart>
              <Gantt.TimelineHeader />
              <Gantt.ScrollContainer>{layers}</Gantt.ScrollContainer>
            </Gantt.Chart>
          </Gantt.Container>
        </Gantt>
      </div>
      <div
        className={styles.footer}
        style={{ left: margin, right: margin, bottom: margin }}
      >
        <span>{title}</span>
        <span>{new Date().toLocaleDateString()}</span>
        <span>{pageNumber}</span>
      </div>
    </div>
  )
}
