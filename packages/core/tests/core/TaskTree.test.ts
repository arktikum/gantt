import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'vitest'

import type { Task, TaskId } from '@/types'

import { TaskTree } from '@/core/TaskTree'

function task(id: TaskId, parentId: TaskId | null = null): Task {
  return {
    id,
    type: 'task',
    name: id as string,
    startDate: new Date(),
    endDate: new Date(),
    progress: 0,
    finished: false,
    pinned: false,
    parentId,
  }
}

function summary(id: TaskId, parentId: TaskId | null = null): Task {
  return { id, type: 'summary', name: id as string, parentId }
}

describe('TaskTree', () => {
  let tree: TaskTree

  beforeEach(() => {
    tree = new TaskTree()
  })

  describe('add()', () => {
    test('should add root tasks', () => {
      tree.add(task('a'))
      tree.add(task('b'))

      assert.deepEqual([...tree.allIds()], ['a', 'b'])
    })

    test('should add child tasks under parent', () => {
      tree.add(summary('parent'))
      tree.add(task('child1', 'parent'))
      tree.add(task('child2', 'parent'))

      assert.deepEqual([...tree.allIds()], ['parent', 'child1', 'child2'])
    })
  })

  describe('addAfter()', () => {
    test('should insert after a sibling', () => {
      tree.add(summary('parent'))
      tree.add(task('a', 'parent'))
      tree.add(task('c', 'parent'))
      tree.addAfter(task('b', 'parent'), 'a')

      assert.deepEqual([...tree.allIds()], ['parent', 'a', 'b', 'c'])
    })
  })

  describe('remove()', () => {
    test('should remove a child task', () => {
      tree.add(summary('parent'))
      tree.add(task('a', 'parent'))
      tree.add(task('b', 'parent'))

      tree.remove('a')

      assert.deepEqual([...tree.allIds()], ['parent', 'b'])
    })

    test('should remove a root task', () => {
      tree.add(task('a'))
      tree.add(task('b'))

      tree.remove('a')

      assert.deepEqual([...tree.allIds()], ['b'])
    })

    test('should remove the whole subtree', () => {
      tree.add(summary('root'))
      tree.add(summary('a', 'root'))
      tree.add(task('a1', 'a'))
      tree.add(task('b', 'root'))

      assert.deepEqual([...tree.remove('a')], ['a', 'a1'])
      assert.deepEqual([...tree.allIds()], ['root', 'b'])
    })
  })

  test('should remove a child of a task with id 0', () => {
    tree.add(summary(0))
    tree.add(task('a', 0))

    tree.remove('a')

    assert.deepEqual(tree.getChildren(0), [])
  })

  describe('allIds()', () => {
    test('should list a single task', () => {
      tree.add(task('a'))

      assert.deepEqual([...tree.allIds()], ['a'])
    })

    test('should be empty for an empty tree', () => {
      assert.deepEqual([...tree.allIds()], [])
    })

    test('should order DFS: parent before children', () => {
      tree.add(summary('root'))
      tree.add(task('c1', 'root'))
      tree.add(task('c2', 'root'))

      assert.deepEqual([...tree.allIds()], ['root', 'c1', 'c2'])
    })

    test('should order DFS nested: grandchildren after children', () => {
      tree.add(summary('root'))
      tree.add(summary('a', 'root'))
      tree.add(task('a1', 'a'))
      tree.add(task('a2', 'a'))
      tree.add(task('b', 'root'))

      assert.deepEqual([...tree.allIds()], ['root', 'a', 'a1', 'a2', 'b'])
    })

    test('should place a subtree before the following sibling', () => {
      tree.add(summary('root'))
      tree.add(summary('a', 'root'))
      tree.add(task('a1', 'a'))
      tree.add(task('b', 'root'))

      assert.deepEqual([...tree.allIds()], ['root', 'a', 'a1', 'b'])
    })

    test('should handle 3-level nesting', () => {
      tree.add(summary('r'))
      tree.add(summary('p1', 'r'))
      tree.add(summary('p2', 'p1'))
      tree.add(task('leaf', 'p2'))
      tree.add(task('sibling', 'r'))

      assert.deepEqual([...tree.allIds()], ['r', 'p1', 'p2', 'leaf', 'sibling'])
    })

    test('should keep sibling subtrees in order', () => {
      tree.add(summary('root'))
      tree.add(summary('a', 'root'))
      tree.add(task('a1', 'a'))
      tree.add(summary('b', 'root'))
      tree.add(task('b1', 'b'))
      tree.add(task('c', 'root'))

      assert.deepEqual([...tree.allIds()], ['root', 'a', 'a1', 'b', 'b1', 'c'])
    })

    test('should order a deeply nested task before its uncles', () => {
      tree.add(summary('root'))
      tree.add(summary('a', 'root'))
      tree.add(summary('a1', 'a'))
      tree.add(task('a1x', 'a1'))
      tree.add(task('a2', 'a'))
      tree.add(task('b', 'root'))

      assert.deepEqual([...tree.allIds()], ['root', 'a', 'a1', 'a1x', 'a2', 'b'])
    })

    test('should reset on clear', () => {
      tree.add(summary('root'))
      tree.add(task('c', 'root'))

      tree.clear()

      assert.deepEqual([...tree.allIds()], [])
    })
  })
})
