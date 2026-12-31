import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'vitest'

import { GanttController } from '@/controller'
import { TaskStore } from '@/core'
import { bindHistory } from '@/history'
import { indentTasks, outdentTasks } from '@/outline'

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
      addTasks(['a'], ['b'], ['c'], ['d'])
      gantt.addDependency({ predecessorId: 'a', successorId: 'b' })

      assert.deepEqual(indentTasks(gantt, store, ['b', 'd']), ['d'])
      assert.deepEqual(outline(), ['a', 'b', 'c+', '.d'])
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
