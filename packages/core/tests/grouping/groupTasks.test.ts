import assert from 'node:assert/strict'
import { test } from 'vitest'

import { TaskStore } from '@/core'
import { groupTasks } from '@/grouping'

test('should group tasks by a property instead of their summaries', () => {
  const plan = new TaskStore()
  plan.addMany([
    { id: 'walls', name: 'Walls', type: 'summary' },
    { id: 'walls10', name: 'Walls', parentId: 'walls', startDate: '2024-01-01', properties: { floor: 'Floor 10' } },
    { id: 'walls2', name: 'Walls', parentId: 'walls', startDate: '2024-01-02', properties: { floor: 'Floor 2' } },
    { id: 'handover', name: 'Handover', type: 'milestone', startDate: '2024-02-01' },
    { id: 'cables2', name: 'Cables', startDate: '2024-01-08', endDate: '2024-01-10', properties: { floor: 'Floor 2' } },
  ])

  const grouped = groupTasks(plan, ({ properties }) => properties?.floor?.toString())

  const [floor2, floor10, noValue] = ['group:Floor 2', 'group:Floor 10', 'group']
  assert.deepEqual(
    grouped.getAll().map(({ id, parentId }) => [id, parentId]),
    [
      [floor2, null],
      ['walls2', floor2],
      ['cables2', floor2],
      [floor10, null],
      ['walls10', floor10],
      [noValue, null],
      ['handover', noValue],
    ]
  )
  assert.deepEqual(grouped.getTaskDates(floor2!), {
    startDate: new Date('2024-01-02'),
    endDate: new Date('2024-01-10'),
  })
  assert.equal(plan.get('walls2')!.parentId, 'walls')
})
