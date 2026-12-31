import { TaskStore } from '@arktikum/gantt-core'
import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import { getDropPosition, getDroppedTaskPosition } from '@/components/TaskList/dropPosition.ts'

describe('getDropPosition', () => {
  test.each([
    ['summary', 0.1, 'before'],
    ['summary', 0.4, 'inside'],
    ['summary', 0.6, 'inside'],
    ['summary', 0.9, 'after'],
    ['task', 0.4, 'before'],
    ['task', 0.6, 'after'],
  ] as const)('%s at %s: %s', (type, offset, expected) => {
    assert.equal(getDropPosition(type, offset), expected)
  })
})

describe('getDroppedTaskPosition', () => {
  test('should place a task last inside a summary', () => {
    const store = new TaskStore()
    store.addMany([
      { id: 'empty', name: 'Empty', type: 'summary' },
      { id: 'group', name: 'Group', type: 'summary' },
      { id: 'a', name: 'A', parentId: 'group' },
      { id: 'b', name: 'B', parentId: 'group' },
    ])

    assert.deepEqual(getDroppedTaskPosition(store, 'empty', 'inside'), { parentId: 'empty', afterId: null })
    assert.deepEqual(getDroppedTaskPosition(store, 'group', 'inside'), { parentId: 'group', afterId: 'b' })
  })
})
