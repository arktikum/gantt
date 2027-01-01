import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'vitest'

import { GanttController } from '@/controller'
import { TaskStore } from '@/core'
import { bindHistory } from '@/history'
import { indentTasks, insertSummary, moveTasksDown, moveTasksUp, outdentTasks } from '@/outline'
import { GanttError } from '@/utils/GanttError.ts'

describe('outline', () => {
  let store: TaskStore
  let gantt: GanttController

  /** Rows of the list, with a dot for each level and "+" for summaries */
  const outline = () =>
    store.getAll().map(({ id, type }) => `${'.'.repeat(store.getLevel(id))}${id}${type === 'summary' ? '+' : ''}`)

  const addTasks = (...tasks: [id: string, parentId?: string][]) =>
    gantt.addTasks(
      tasks.map(([id, parentId], day) => ({
        id,
        name: id,
        parentId,
        startDate: new Date(Date.UTC(2024, 0, day + 1)),
        type: tasks.some(([, parent]) => parent === id) ? 'summary' : 'task',
      }))
    )

  beforeEach(() => {
    store = new TaskStore()
    gantt = new GanttController({ taskStore: store })
  })

  describe('indentTasks()', () => {
    test('should turn a list into a group', () => {
      addTasks(['floor'], ['formwork'], ['concrete'], ['roof'])

      assert.deepEqual(indentTasks(gantt, store, ['concrete', 'formwork']), ['formwork', 'concrete'])
      assert.deepEqual(outline(), ['floor+', '.formwork', '.concrete', 'roof'])
      assert.deepEqual(store.getTaskDates('floor'), {
        startDate: new Date('2024-01-02'),
        endDate: new Date('2024-01-04'),
      })
    })

    test('should move a group as a whole to the end of the previous one', () => {
      addTasks(['a'], ['a1', 'a'], ['b'], ['b1', 'b'])

      assert.deepEqual(indentTasks(gantt, store, ['b', 'b1']), ['b'])
      assert.deepEqual(outline(), ['a+', '.a1', '.b+', '..b1'])
    })

    test('should keep the tasks on one level when the first one has nothing above', () => {
      addTasks(['a'], ['b'], ['c'])

      assert.deepEqual(indentTasks(gantt, store, ['a', 'b']), [])
      assert.deepEqual(outline(), ['a', 'b', 'c'])
    })

    test('should not move a task under the one it is linked to', () => {
      addTasks(['a'], ['b'])
      gantt.addDependency({ predecessorId: 'a', successorId: 'b' })

      assert.throws(() => indentTasks(gantt, store, ['b']), GanttError)
      assert.deepEqual(outline(), ['a', 'b'])
    })

    test('should expand the new parent', () => {
      addTasks(['a'], ['a1', 'a'], ['b'])
      gantt.setCollapsed('a', true)

      indentTasks(gantt, store, ['b'])

      assert.equal(store.isVisible('b'), true)
    })

    test('should not leave an empty summary when the move is rejected by a handler', () => {
      addTasks(['a'], ['b'])
      const unsubscribe = gantt.on('tasks:moved', ({ taskId, from }) => {
        unsubscribe()
        gantt.moveTask(taskId, from.parentId, from.afterId)
      })

      indentTasks(gantt, store, ['b'])

      assert.deepEqual(outline(), ['a', 'b'])
    })
  })

  describe('outdentTasks()', () => {
    test('should place the tasks after their parent in the same order', () => {
      addTasks(['a'], ['a1', 'a'], ['a2', 'a'], ['a3', 'a'], ['b'])

      assert.deepEqual(outdentTasks(gantt, store, ['a1', 'a3', 'b']), ['a1', 'a3'])
      assert.deepEqual(outline(), ['a+', '.a2', 'a1', 'a3', 'b'])
    })

    test('should move only one level up', () => {
      addTasks(['a'], ['a1', 'a'], ['a11', 'a1'], ['a12', 'a1'])

      outdentTasks(gantt, store, ['a11'])

      assert.deepEqual(outline(), ['a+', '.a1+', '..a12', '.a11'])
    })

    test('should turn a summary without subtasks into a task', () => {
      addTasks(['a'], ['a1', 'a'], ['a2', 'a'])

      outdentTasks(gantt, store, ['a1', 'a2'])

      assert.deepEqual(outline(), ['a', 'a1', 'a2'])
    })
  })

  describe('moveTasksUp() and moveTasksDown()', () => {
    test('should move a task over a whole group, but not out of its own', () => {
      addTasks(['a'], ['a1', 'a'], ['a2', 'a'], ['b'])

      assert.deepEqual(moveTasksUp(gantt, store, ['b']), ['b'])
      assert.deepEqual(outline(), ['b', 'a+', '.a1', '.a2'])

      assert.deepEqual(moveTasksDown(gantt, store, ['b']), ['b'])
      assert.deepEqual(outline(), ['a+', '.a1', '.a2', 'b'])

      assert.deepEqual(moveTasksDown(gantt, store, ['a2']), [])
      assert.deepEqual(moveTasksUp(gantt, store, ['a1']), [])
    })

    test('should keep the order of several tasks, also at the end of the group', () => {
      addTasks(['a'], ['b'], ['c'], ['d'])

      moveTasksDown(gantt, store, ['a', 'b'])
      assert.deepEqual(outline(), ['c', 'a', 'b', 'd'])
      moveTasksDown(gantt, store, ['a', 'b'])
      moveTasksDown(gantt, store, ['a', 'b'])
      assert.deepEqual(outline(), ['c', 'd', 'a', 'b'])

      moveTasksUp(gantt, store, ['c', 'a', 'b'])
      assert.deepEqual(outline(), ['c', 'a', 'b', 'd'])
    })
  })

  describe('insertSummary()', () => {
    const insert = (ids: string[]) => {
      const { id } = insertSummary(gantt, store, 'New', ids)
      return outline().map((row) => row.replace(String(id), 'new'))
    }

    test('should wrap tasks of different groups at the place of the first one', () => {
      addTasks(['a'], ['a1', 'a'], ['a2', 'a'], ['b'], ['b1', 'b'], ['c'])

      assert.deepEqual(insert(['c', 'b', 'b1', 'a2']), ['a+', '.a1', '.new+', '..a2', '..b+', '...b1', '..c'])
    })

    test('should add an empty summary to the end when there is nothing to wrap', () => {
      addTasks(['a'])

      assert.deepEqual(insert([]), ['a', 'new+'])
    })

    test('should be undone in one step', () => {
      addTasks(['a'], ['b'], ['c'])
      const history = bindHistory(gantt)
      const before = store.getAll()
      insertSummary(gantt, store, 'New', ['b', 'c'])
      const after = store.getAll()

      history.back()
      assert.deepEqual(store.getAll(), before)
      history.forward()
      assert.deepEqual(store.getAll(), after)
    })
  })

  test('should be undone in one step', () => {
    addTasks(['a'], ['b'], ['c'])
    const history = bindHistory(gantt)
    const states = [store.getAll()]
    indentTasks(gantt, store, ['b', 'c'])
    states.push(store.getAll())
    outdentTasks(gantt, store, ['b', 'c'])

    history.back()
    assert.deepEqual(store.getAll(), states[1])
    history.back()
    assert.deepEqual(store.getAll(), states[0])
    assert.equal(history.back(), false)
  })
})
