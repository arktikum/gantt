import type { ILabelLayout, ITaskComputed } from '@arktikum/gantt-core'

import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, test } from 'vitest'

import { TaskBar } from '@/components/TaskBars/TaskBar.tsx'

const TASK_ID = 'Customer portal/Design/Create wireframes.md'
const TASK_NAME = 'Create wireframes'

function createTask(position: ILabelLayout['position']): ITaskComputed {
  const startDate = new Date('2024-01-10')
  const endDate = new Date('2024-01-20')

  return {
    id: TASK_ID,
    task: {
      id: TASK_ID,
      name: TASK_NAME,
      type: 'task',
      parentId: null,
      progress: 0,
      finished: false,
      pinned: false,
      startDate,
      endDate,
    },
    children: [],
    dates: { startDate, endDate },
    level: 0,
    rowIndex: 0,
    isVisible: true,
    isCollapsed: false,
    matchesFilter: true,
    isCritical: false,
    isRelaxedCritical: false,
    isDelayed: false,
    missesDeadline: false,
    isLate: false,
    layout: {
      taskId: TASK_ID,
      bar: { x: 0, y: 0, width: 200, height: 24, progressWidth: 0 },
      label: { x: 0, y: 0, maxWidth: 200, position },
      y: 0,
    },
  }
}

describe('TaskBar', () => {
  test.each(['inside', 'outside-right'] as const)('should show the task name in the %s label', (position) => {
    const html = renderToStaticMarkup(
      <TaskBar
        task={createTask(position)}
        offsetX={0}
        offsetY={0}
        isSelected={false}
        onClick={() => {}}
        onDoubleClick={() => {}}
      />
    )

    assert.ok(html.includes(`>${TASK_NAME}</span>`))
    assert.ok(!html.includes(TASK_ID))
  })
})
