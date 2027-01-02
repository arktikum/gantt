import { createGantt, TaskStore } from '@arktikum/gantt-core'
import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import { fitTimeline, getPrintedDates } from '@/print/pages.ts'

describe('fitTimeline', () => {
  const config = createGantt().getTimelineConfig()

  test.each([
    { endDate: '2024-01-15', unit: 'day', columns: 14 },
    { endDate: '2024-06-01', unit: 'week', columns: 22 },
    { endDate: '2025-06-15', unit: 'month', columns: 18 },
    { endDate: '2034-01-01', unit: 'year', columns: 10 },
  ])('should use $unit columns until $endDate', ({ endDate, unit, columns }) => {
    const timeline = fitTimeline({ ...config, startDate: new Date('2024-01-01'), endDate: new Date(endDate) }, 800)
    assert.deepEqual([timeline.unit, timeline.pixelsPerUnit], [unit, 800 / columns])
  })
})

describe('getPrintedDates', () => {
  test('should use only the visible tasks', () => {
    const taskStore = new TaskStore()
    taskStore.addMany([
      { id: 'group', name: 'Group', type: 'summary' },
      { id: 'a', name: 'A', parentId: 'group', startDate: '2024-01-01', endDate: '2024-01-11' },
      { id: 'b', name: 'B', parentId: 'group', startDate: '2024-03-01', endDate: '2024-04-01' },
    ])
    taskStore.setFilter(({ id }) => id === 'a')

    assert.deepEqual(getPrintedDates(taskStore), {
      startDate: new Date('2023-12-31T19:12:00Z'),
      endDate: new Date('2024-01-13'),
    })
  })
})
