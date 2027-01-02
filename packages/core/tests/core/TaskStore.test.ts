import { visibleTaskIds } from '@tests/helpers/taskStore.ts'
import assert from 'node:assert/strict'
import { describe, test, beforeEach } from 'vitest'

import { TaskStore } from '@/core'

describe('TaskStore', () => {
  let store: TaskStore

  beforeEach(() => {
    store = new TaskStore()
  })

  describe('add()', () => {
    test('should add a standard task', () => {
      const task = store.add({
        name: 'Test Task',
        startDate: new Date('2024-01-10'),
        endDate: new Date('2024-01-20'),
      })

      assert.ok(task.id)
      assert.equal(task.name, 'Test Task')
      assert.equal(task.type, 'task')
      assert.deepEqual(task.startDate, new Date('2024-01-10'))
      assert.deepEqual(task.endDate, new Date('2024-01-20'))
    })

    test('should add a task with custom ID', () => {
      const task = store.add({
        id: 'custom-id',
        name: 'Task',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-05'),
      })

      assert.equal(task.id, 'custom-id')
    })

    test('should add a milestone', () => {
      const task = store.add({
        name: 'Release',
        type: 'milestone',
        startDate: new Date('2024-02-01'),
      })

      assert.equal(task.type, 'milestone')
      assert.equal(task.name, 'Release')
      if (task.type === 'milestone') {
        assert.deepEqual(task.date, new Date('2024-02-01'))
      }
    })

    test('should add a summary task', () => {
      const task = store.add({
        name: 'Project Phase',
        type: 'summary',
      })

      assert.equal(task.type, 'summary')
      assert.equal(task.name, 'Project Phase')
    })

    test('should calculate endDate from duration', () => {
      const task = store.add({
        name: 'Task',
        startDate: new Date('2024-01-01'),
        duration: 5, // 5 days
      })

      if (task.type === 'task') {
        const expectedEnd = new Date('2024-01-06')
        assert.deepEqual(task.endDate, expectedEnd)
      }
    })

    test('should default progress to 0', () => {
      const task = store.add({
        name: 'Task',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-05'),
      })

      if (task.type === 'task') {
        assert.equal(task.progress, 0)
      }
    })

    test('should clamp progress between 0 and 100', () => {
      const task1 = store.add({
        id: 't1',
        name: 'Task 1',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-05'),
        progress: -10,
      })

      const task2 = store.add({
        id: 't2',
        name: 'Task 2',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-05'),
        progress: 150,
      })

      if (task1.type === 'task') {
        assert.equal(task1.progress, 0)
      }
      if (task2.type === 'task') {
        assert.equal(task2.progress, 100)
      }
    })

    test('should throw on duplicate ID', () => {
      store.add({ id: 'test', name: 'Task 1', startDate: new Date(), endDate: new Date() })

      assert.throws(() => {
        store.add({ id: 'test', name: 'Task 2', startDate: new Date(), endDate: new Date() })
      }, /already exists/)
    })

    test('should generate unique IDs', () => {
      const task1 = store.add({ name: 'Task 1', startDate: new Date(), endDate: new Date() })
      const task2 = store.add({ name: 'Task 2', startDate: new Date(), endDate: new Date() })

      assert.notEqual(task1.id, task2.id)
    })
  })

  describe('addMany()', () => {
    test('should add multiple tasks', () => {
      const tasks = store.addMany([
        { name: 'Task 1', startDate: new Date(), endDate: new Date() },
        { name: 'Task 2', startDate: new Date(), endDate: new Date() },
        { name: 'Task 3', startDate: new Date(), endDate: new Date() },
      ])

      assert.equal(tasks.length, 3)
      assert.equal(store.size, 3)
    })
  })

  describe('get()', () => {
    test('should return task by ID', () => {
      store.add({ id: 'test', name: 'Test', startDate: new Date(), endDate: new Date() })

      const task = store.get('test')

      assert.ok(task)
      assert.equal(task.name, 'Test')
    })

    test('should return undefined for non-existent ID', () => {
      const task = store.get('non-existent')

      assert.equal(task, undefined)
    })
  })

  describe('update()', () => {
    test('should update task name', () => {
      store.add({ id: 'test', name: 'Original', startDate: new Date(), endDate: new Date() })

      const updated = store.update('test', { name: 'Updated' })

      assert.ok(updated)
      assert.equal(updated.name, 'Updated')
    })

    test('should update task dates', () => {
      store.add({
        id: 'test',
        name: 'Task',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-05'),
      })

      const updated = store.update('test', {
        startDate: new Date('2024-02-01'),
        endDate: new Date('2024-02-10'),
      })

      assert.ok(updated)
      if (updated.type === 'task') {
        assert.deepEqual(updated.startDate, new Date('2024-02-01'))
        assert.deepEqual(updated.endDate, new Date('2024-02-10'))
      }
    })

    test('should keep, change and clear category', () => {
      for (const type of ['task', 'summary', 'milestone'] as const) {
        store.add({ id: type, name: 'Task', type, categoryId: 'todo' })

        assert.equal(store.update(type, { name: 'Updated' })?.categoryId, 'todo')
        assert.equal(store.update(type, { categoryId: 'done' })?.categoryId, 'done')
        assert.equal(store.update(type, { categoryId: null })?.categoryId, undefined)
      }
    })

    test('should update progress', () => {
      store.add({
        id: 'test',
        name: 'Task',
        startDate: new Date(),
        endDate: new Date(),
        progress: 0,
      })

      const updated = store.update('test', { progress: 50 })

      assert.ok(updated)
      if (updated.type === 'task') {
        assert.equal(updated.progress, 50)
      }
    })

    test('should turn a task into a milestone at its start', () => {
      store.add({
        id: 'a',
        name: 'A',
        startDate: '2024-01-01',
        endDate: '2024-01-05',
        progress: 50,
        categoryId: 'todo',
        properties: { cost: 5 },
      })

      assert.deepEqual(store.update('a', { type: 'milestone' }), {
        id: 'a',
        type: 'milestone',
        name: 'A',
        date: new Date('2024-01-01'),
        pinned: false,
        parentId: null,
        categoryId: 'todo',
        properties: { cost: 5 },
        deadline: undefined,
      })
    })

    test('should turn a milestone into a one-day task', () => {
      store.add({ id: 'a', name: 'A', type: 'milestone', startDate: '2024-01-01' })
      store.add({ id: 'b', name: 'B', type: 'milestone', startDate: '2024-01-01' })

      store.update('a', { type: 'task' })
      store.update('b', { type: 'task', startDate: '2024-02-01' })

      assert.deepEqual(store.getTaskDates('a'), { startDate: new Date('2024-01-01'), endDate: new Date('2024-01-02') })
      assert.deepEqual(store.getTaskDates('b'), { startDate: new Date('2024-02-01'), endDate: new Date('2024-02-02') })
    })

    test('should take the dates of a new summary from its children and keep them when it is a task again', () => {
      store.add({ id: 'root', name: 'Root', type: 'summary' })
      store.add({ id: 'a', name: 'A', parentId: 'root', startDate: '2024-01-01', endDate: '2024-01-02' })
      store.add({ id: 'b', name: 'B', parentId: 'a', startDate: '2024-02-01', endDate: '2024-02-05' })
      const dates = { startDate: new Date('2024-02-01'), endDate: new Date('2024-02-05') }

      store.update('a', { type: 'summary' })
      assert.deepEqual(store.getTaskDates('a'), dates)
      assert.deepEqual(store.getTaskDates('root'), dates)

      store.remove('b')
      store.update('a', { type: 'task' })
      assert.deepEqual(store.getTaskDates('a'), dates)
    })

    test('should return undefined for non-existent task', () => {
      const updated = store.update('non-existent', { name: 'Updated' })

      assert.equal(updated, undefined)
    })
  })

  describe('remove()', () => {
    test('should remove a task', () => {
      store.add({ id: 'test', name: 'Task', startDate: new Date(), endDate: new Date() })

      const removed = store.remove('test')

      assert.deepEqual([...removed], ['test'])
      assert.equal(store.has('test'), false)
    })

    test('should return nothing for non-existent task', () => {
      const removed = store.remove('non-existent')

      assert.equal(removed.length, 0)
    })

    test('should remove the whole subtree', () => {
      store.add({ id: 'parent', name: 'Parent', type: 'summary' })
      store.add({ id: 'child', name: 'Child', parentId: 'parent' })

      const removed = store.remove('parent')

      assert.deepEqual([...removed], ['parent', 'child'])
      assert.equal(store.has('child'), false)
    })

    test('should drop the row index of a removed task', () => {
      store.add({ id: 'a', name: 'A' })
      store.add({ id: 'b', name: 'B' })

      store.remove('a')

      assert.equal(store.getIndex('a'), -1)
      assert.equal(store.getIndex('b'), 0)
    })
  })

  describe('removeMany()', () => {
    test('should remove multiple tasks', () => {
      store.add({ id: 't1', name: 'Task 1', startDate: new Date(), endDate: new Date() })
      store.add({ id: 't2', name: 'Task 2', startDate: new Date(), endDate: new Date() })
      store.add({ id: 't3', name: 'Task 3', startDate: new Date(), endDate: new Date() })

      const removed = store.removeMany(['t1', 't3'])

      assert.deepEqual(removed, ['t1', 't3'])
      assert.equal(store.size, 1)
      assert.ok(store.has('t2'))
    })
  })

  describe('has()', () => {
    test('should return true for existing task', () => {
      store.add({ id: 'test', name: 'Task', startDate: new Date(), endDate: new Date() })

      assert.equal(store.has('test'), true)
    })

    test('should return false for non-existent task', () => {
      assert.equal(store.has('non-existent'), false)
    })
  })

  describe('size', () => {
    test('should return correct count', () => {
      assert.equal(store.size, 0)

      store.add({ name: 'Task 1', startDate: new Date(), endDate: new Date() })
      assert.equal(store.size, 1)

      store.add({ name: 'Task 2', startDate: new Date(), endDate: new Date() })
      assert.equal(store.size, 2)
    })
  })

  describe('collapse', () => {
    test('collapseAll() should hide children', () => {
      store.add({ id: 'parent', name: 'Parent', type: 'summary' })
      store.add({ id: 'child', name: 'Child', parentId: 'parent' })

      store.collapseAll()

      assert.deepEqual(visibleTaskIds(store), ['parent'])
    })

    test('collapseAll() should collapse nested summaries and keep root tasks visible', () => {
      store.add({ id: 'outer', name: 'Outer', type: 'summary' })
      store.add({ id: 'inner', name: 'Inner', type: 'summary', parentId: 'outer' })
      store.add({ id: 'leaf', name: 'Leaf', parentId: 'inner' })
      store.add({ id: 'sibling', name: 'Sibling', parentId: 'outer' })
      store.add({ id: 'root-task', name: 'Root task' })

      store.collapseAll()

      assert.deepEqual(visibleTaskIds(store), ['outer', 'root-task'])
      assert.equal(store.getIndex('root-task'), 1)

      store.setCollapsed('outer', false)

      assert.deepEqual(visibleTaskIds(store), ['outer', 'inner', 'sibling', 'root-task'])
    })

    test('should keep a task added under a collapsed parent hidden', () => {
      store.add({ id: 'parent', name: 'Parent', type: 'summary' })
      store.setCollapsed('parent', true)

      store.add({ id: 'child', name: 'Child', parentId: 'parent' })

      assert.deepEqual(visibleTaskIds(store), ['parent'])
      assert.equal(store.isVisible('child'), false)
    })

    test('should keep inner summaries collapsed when expanding an outer one', () => {
      store.add({ id: 'outer', name: 'Outer', type: 'summary' })
      store.add({ id: 'inner', name: 'Inner', type: 'summary', parentId: 'outer' })
      store.add({ id: 'leaf', name: 'Leaf', parentId: 'inner' })
      store.setCollapsed('inner', true)
      store.setCollapsed('outer', true)

      store.setCollapsed('outer', false)

      assert.deepEqual(visibleTaskIds(store), ['outer', 'inner'])
    })

    test('should drop the row index of a hidden task', () => {
      store.add({ id: 'parent', name: 'Parent', type: 'summary' })
      store.add({ id: 'child', name: 'Child', parentId: 'parent' })

      store.setCollapsed('parent', true)

      assert.equal(store.getIndex('child'), -1)
    })
  })

  describe('filter', () => {
    beforeEach(() => {
      store.addMany([
        { id: 'floor1', name: 'Floor 1', type: 'summary' },
        { id: 'cables1', name: 'Cables', parentId: 'floor1' },
        { id: 'walls1', name: 'Walls', parentId: 'floor1' },
        { id: 'floor2', name: 'Floor 2', type: 'summary' },
        { id: 'walls2', name: 'Walls', parentId: 'floor2' },
      ])
    })

    test('should show matches with their parents, also in collapsed summaries', () => {
      store.setCollapsed('floor1', true)

      store.setFilter(({ id }) => id === 'cables1')
      assert.deepEqual(visibleTaskIds(store), ['floor1', 'cables1'])
      assert.equal(store.matchesFilter('floor1'), false)
      assert.equal(store.matchingSize, 1)

      store.setFilter(null)
      assert.deepEqual(visibleTaskIds(store), ['floor1', 'floor2', 'walls2'])
    })

    test('should show new tasks at their place', () => {
      store.setFilter(({ id }) => id === 'cables1')

      store.add({ id: 'new', name: 'New', parentId: 'floor1' })
      store.add({ id: 'last', name: 'Last' })

      assert.deepEqual(visibleTaskIds(store), ['floor1', 'cables1', 'new', 'last'])
    })

    test('should keep tasks hidden after expanding, collapsing and moving', () => {
      store.setFilter(({ id }) => id === 'cables1')

      store.setCollapsed('floor1', true)
      store.setCollapsed('floor1', false)
      store.expandAll()
      store.moveTask('floor1', null, 'floor2')

      assert.deepEqual(visibleTaskIds(store), ['floor1', 'cables1'])
    })

    test('should show the hidden parent of a match that is moved into it', () => {
      store.setFilter(({ id }) => id === 'cables1')

      store.moveTask('cables1', 'floor2', null)

      assert.deepEqual(visibleTaskIds(store), ['floor1', 'floor2', 'cables1'])
    })
  })

  describe('clear()', () => {
    test('should remove all tasks', () => {
      store.add({ id: 't1', name: 'Task 1', startDate: new Date(), endDate: new Date() })
      store.add({ id: 't2', name: 'Task 2', startDate: new Date(), endDate: new Date() })

      store.clear()

      assert.equal(store.size, 0)
    })
  })
})
