import { visibleTaskIds } from '@tests/helpers/taskStore.ts'
import assert from 'node:assert/strict'
import { describe, test, beforeEach } from 'vitest'

import { TaskStore } from '@/core'

describe('TaskStore hierarchy', () => {
  let store: TaskStore

  beforeEach(() => {
    store = new TaskStore()
  })

  describe('children and levels', () => {
    test('should track children on add', () => {
      store.add({ id: 'parent', type: 'summary', name: 'Parent' })
      store.add({ id: 'child1', type: 'task', name: 'Child 1', parentId: 'parent', startDate: new Date(), endDate: new Date() })
      store.add({ id: 'child2', type: 'task', name: 'Child 2', parentId: 'parent', startDate: new Date(), endDate: new Date() })

      const children = store.getChildren('parent')
      assert.equal(children.length, 2)
      assert.ok(children.includes('child1'))
      assert.ok(children.includes('child2'))
    })

    test('should calculate hierarchy levels', () => {
      store.add({ id: 'root', type: 'summary', name: 'Root' })
      store.add({ id: 'level1', type: 'summary', name: 'Level 1', parentId: 'root' })
      store.add({ id: 'level2', type: 'task', name: 'Level 2', parentId: 'level1', startDate: new Date(), endDate: new Date() })

      assert.equal(store.getLevel('root'), 0)
      assert.equal(store.getLevel('level1'), 1)
      assert.equal(store.getLevel('level2'), 2)
    })
  })

  describe('getChildren()', () => {
    test('should return direct children only', () => {
      store.add({ id: 'parent', type: 'summary', name: 'Parent' })
      store.add({ id: 'child1', type: 'summary', name: 'Child 1', parentId: 'parent' })
      store.add({ id: 'grandchild', type: 'task', name: 'Grandchild', parentId: 'child1', startDate: new Date(), endDate: new Date() })

      const children = store.getChildren('parent')
      assert.equal(children.length, 1)
      assert.ok(children.includes('child1'))
      assert.ok(!children.includes('grandchild'))
    })

    test('should return empty array for leaf task', () => {
      store.add({ id: 'leaf', type: 'task', name: 'Leaf', startDate: new Date(), endDate: new Date() })

      assert.deepEqual(store.getChildren('leaf'), [])
    })
  })

  describe('getTaskDates()', () => {
    test('should return dates for standard task', () => {
      store.add({
        id: 'task',
        type: 'task',
        name: 'Task',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-10'),
      })

      const dates = store.getTaskDates('task')
      assert.deepEqual(dates?.startDate, new Date('2024-01-01'))
      assert.deepEqual(dates?.endDate, new Date('2024-01-10'))
    })

    test('should return same date for milestone', () => {
      store.add({
        id: 'milestone',
        type: 'milestone',
        name: 'Milestone',
        startDate: new Date('2024-02-01'),
      })

      const dates = store.getTaskDates('milestone')
      assert.deepEqual(dates?.startDate, new Date('2024-02-01'))
      assert.deepEqual(dates?.endDate, new Date('2024-02-01'))
    })

    test('should calculate rollup dates for summary', () => {
      store.add({ id: 'summary', type: 'summary', name: 'Summary' })
      store.add({
        id: 'child',
        type: 'task',
        name: 'Child',
        parentId: 'summary',
        startDate: new Date('2024-01-05'),
        endDate: new Date('2024-01-15'),
      })

      const dates = store.getTaskDates('summary')
      assert.deepEqual(dates?.startDate, new Date('2024-01-05'))
      assert.deepEqual(dates?.endDate, new Date('2024-01-15'))
    })

    test('should update summary dates when child is updated', () => {
      store.add({ id: 'summary', type: 'summary', name: 'Summary' })
      store.add({
        id: 'child',
        type: 'task',
        name: 'Child',
        parentId: 'summary',
        startDate: new Date('2024-01-05'),
        endDate: new Date('2024-01-15'),
      })

      store.update('child', { endDate: new Date('2024-01-25') })

      const dates = store.getTaskDates('summary')
      assert.deepEqual(dates?.endDate, new Date('2024-01-25'))
    })

    test('should update summary dates when child is removed', () => {
      store.add({ id: 'summary', type: 'summary', name: 'Summary' })
      store.add({
        id: 'child1',
        type: 'task',
        name: 'Child 1',
        parentId: 'summary',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-10'),
      })
      store.add({
        id: 'child2',
        type: 'task',
        name: 'Child 2',
        parentId: 'summary',
        startDate: new Date('2024-01-05'),
        endDate: new Date('2024-01-20'),
      })

      store.remove('child2')

      const dates = store.getTaskDates('summary')
      assert.deepEqual(dates?.startDate, new Date('2024-01-01'))
      assert.deepEqual(dates?.endDate, new Date('2024-01-10'))
    })
  })

  describe('visible order', () => {
    test('should return tasks with parents before children', () => {
      store.add({ id: 'root', type: 'summary', name: 'Root' })
      store.add({ id: 'child1', type: 'summary', name: 'Child 1', parentId: 'root' })
      store.add({ id: 'child2', type: 'task', name: 'Child 2', parentId: 'root', startDate: new Date(), endDate: new Date() })
      store.add({ id: 'grandchild', type: 'task', name: 'Grandchild', parentId: 'child1', startDate: new Date(), endDate: new Date() })

      const sorted = visibleTaskIds(store)

      const rootIdx = sorted.indexOf('root')
      const child1Idx = sorted.indexOf('child1')
      const grandchildIdx = sorted.indexOf('grandchild')

      assert.ok(rootIdx < child1Idx, 'root should come before child1')
      assert.ok(child1Idx < grandchildIdx, 'child1 should come before grandchild')
    })

    test('should update when task is removed', () => {
      store.add({ id: 'a', type: 'task', name: 'A', startDate: new Date(), endDate: new Date() })
      store.add({ id: 'b', type: 'task', name: 'B', startDate: new Date(), endDate: new Date() })

      store.remove('a')

      const sorted = visibleTaskIds(store)
      assert.equal(sorted.length, 1)
      assert.equal(sorted[0], 'b')
    })
  })
})
