import { createGantt, TaskStore } from '@arktikum/gantt-core'
import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import { getFilterPredicate, type TaskFilter } from '@/components/TaskList/taskFilter.ts'

describe('getFilterPredicate', () => {
  const getMatches = (filter: TaskFilter) => {
    const taskStore = new TaskStore()
    const gantt = createGantt({ taskStore })
    gantt.addTasks([
      { id: 'group', name: 'Group', type: 'summary' },
      { id: 'cables', name: 'Cables', finished: true, categoryId: 1, properties: { department: 'Electrical' } },
      { id: 'sockets', name: 'Sockets', categoryId: 1, properties: { department: 'Electrical' } },
      { id: 'pipes', name: 'Pipes', categoryId: 2, properties: { department: 'Plumbing' } },
      { id: 'handover', name: 'Handover', type: 'milestone' },
    ])
    const predicate = getFilterPredicate(filter, gantt, taskStore)
    return (
      predicate &&
      taskStore
        .getAll()
        .filter(predicate)
        .map(({ id }) => id)
    )
  }

  test('should match any value of a property, but all the conditions', () => {
    assert.deepEqual(getMatches({ properties: { department: ['Electrical', 'Plumbing'] } }), [
      'cables',
      'sockets',
      'pipes',
    ])
    assert.deepEqual(getMatches({ isNotFinished: true, categoryIds: [1] }), ['sockets'])
  })

  test('should skip summaries for tasks that are not finished', () => {
    assert.deepEqual(getMatches({ isNotFinished: true }), ['sockets', 'pipes', 'handover'])
  })

  test('should find a group by the dates of its subtasks', () => {
    const taskStore = new TaskStore()
    const gantt = createGantt({ taskStore })
    gantt.addTasks([
      { id: 'late', name: 'Late', type: 'summary', deadline: '2024-01-05' },
      { id: 'task', name: 'Task', parentId: 'late', startDate: '2024-01-04', endDate: '2024-01-06' },
      { id: 'onTime', name: 'On time', startDate: '2024-01-04', endDate: '2024-01-05', deadline: '2024-01-05' },
    ])
    const predicate = getFilterPredicate({ missesDeadline: true }, gantt, taskStore)!
    assert.deepEqual(
      taskStore
        .getAll()
        .filter(predicate)
        .map(({ id }) => id),
      ['late']
    )
  })

  test('should ignore the critical path while it is off', () => {
    const gantt = createGantt({ criticalPath: { enabled: false } })
    assert.equal(getFilterPredicate({ isCritical: true }, gantt, new TaskStore()), null)
  })

  test('should have no predicate without conditions', () => {
    assert.equal(getMatches({ isCritical: false, categoryIds: [], properties: { department: [] } }), null)
  })
})
