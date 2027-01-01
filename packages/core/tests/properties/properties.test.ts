import assert from 'node:assert/strict'
import { test } from 'vitest'

import { TaskStore } from '@/core'
import { getPropertyValues } from '@/properties'

test('getPropertyValues should sum the subtasks of every level', () => {
  const taskStore = new TaskStore()
  taskStore.addMany([
    { id: 'project', name: 'Project', type: 'summary', properties: { cost: 1000, risk: 3 } },
    { id: 'phase', name: 'Phase', type: 'summary', parentId: 'project' },
    { id: 'a', name: 'A', parentId: 'phase', properties: { cost: 10, risk: 1 } },
    { id: 'b', name: 'B', parentId: 'phase', properties: { cost: 5 } },
    { id: 'payment', name: 'Payment', type: 'milestone', parentId: 'project', properties: { cost: 100 } },
    { id: 'empty', name: 'Empty', type: 'summary', parentId: 'project' },
  ])

  assert.deepEqual(
    getPropertyValues(taskStore, { id: 'cost', name: 'Cost', type: 'number', summary: 'sum' }),
    new Map([
      ['payment', 100],
      ['b', 5],
      ['a', 10],
      ['phase', 15],
      ['project', 115],
    ])
  )
  assert.deepEqual(
    getPropertyValues(taskStore, { id: 'risk', name: 'Risk', type: 'number' }),
    new Map([
      ['a', 1],
      ['project', 3],
    ])
  )
})
