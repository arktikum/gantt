import type { ITaskComputed, Task } from '@arktikum/gantt-core'

import { ListItemColumn } from '@arktikum/components-react'

import type { TaskListColumn } from './columns.ts'

import { COLUMNS } from './columns.ts'
import { getLastDay } from './getLastDay.ts'

const DATE_FORMAT = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
const FULL_DATE_FORMAT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })

interface TaskListRowColumnProps {
  column: TaskListColumn
  task: Task
  dates: ITaskComputed['dates']
}

export function TaskListRowColumn({ column, task, dates }: TaskListRowColumnProps) {
  const { width } = COLUMNS[column]

  switch (column) {
    case 'start':
      return (
        <DateColumn
          width={width}
          date={dates.startDate}
        />
      )
    case 'end':
      return (
        <DateColumn
          width={width}
          date={getLastDay(dates)}
        />
      )
    case 'progress':
      return <ListItemColumn width={width}>{task.type === 'task' && `${task.progress}%`}</ListItemColumn>
  }
}

function DateColumn({ width, date }: { width: number; date: Date }) {
  return (
    <ListItemColumn
      width={width}
      title={FULL_DATE_FORMAT.format(date)}
    >
      {DATE_FORMAT.format(date)}
    </ListItemColumn>
  )
}
