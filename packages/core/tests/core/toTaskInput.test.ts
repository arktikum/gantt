import assert from 'node:assert/strict'
import { test } from 'vitest'

import { TaskStore } from '@/core'
import { toTaskInput } from '@/core/toTaskInput.ts'

test('toTaskInput() should make a copy of a plan that keeps its dates', () => {
  const plan = new TaskStore()
  plan.addMany([
    { id: 'summary', name: 'Summary', type: 'summary' },
    { id: 'task', name: 'Task', parentId: 'summary', startDate: '2024-01-01', endDate: '2024-01-03' },
    { id: 'milestone', name: 'Milestone', type: 'milestone', startDate: '2024-01-05' },
  ])
  const ids = ['summary', 'task', 'milestone']
  const dates = ids.map((id) => plan.getTaskDates(id))

  const copy = new TaskStore()
  copy.addMany(plan.getAll().map(toTaskInput))
  plan.update('task', { startDate: '2024-02-01', endDate: '2024-02-03' })
  plan.update('milestone', { startDate: '2024-02-05' })

  assert.deepEqual(
    ids.map((id) => copy.getTaskDates(id)),
    dates
  )
})
