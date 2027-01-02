import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'vitest'

import { GanttController } from '@/controller'

describe('progress of summaries', () => {
  let gantt: GanttController

  beforeEach(() => {
    gantt = new GanttController()
    gantt.addTasks([
      { id: 'project', name: 'Project', type: 'summary' },
      { id: 'planning', name: 'Planning', type: 'summary', parentId: 'project' },
      // 9 working days
      { id: 'long', name: 'Long', parentId: 'planning', startDate: '2024-01-01', endDate: '2024-01-12', progress: 100 },
      { id: 'short', name: 'Short', parentId: 'planning', startDate: '2024-01-12', endDate: '2024-01-13' },
      { id: 'approved', name: 'Approved', parentId: 'planning', type: 'milestone', startDate: '2024-01-15' },
      // Also 10 working days
      { id: 'build', name: 'Build', parentId: 'project', startDate: '2024-01-15', endDate: '2024-01-27' },
    ])
  })

  function getProgress(): (number | undefined)[] {
    return [gantt.getProgress('planning'), gantt.getProgress('project')]
  }

  test('should count long subtasks more than short ones', () => {
    assert.deepEqual(getProgress(), [90, 45])
  })

  test('should follow the changes of subtasks', () => {
    getProgress()
    gantt.updateTask('build', { progress: 29 })
    assert.deepEqual(getProgress(), [90, 59])
    gantt.updateTask('short', { finished: true })
    assert.deepEqual(getProgress(), [100, 64])
    gantt.updateTask('long', { progress: 0, endDate: '2024-01-02' })
    assert.deepEqual(getProgress(), [50, 32])
    gantt.moveTask('build', 'planning', null)
    assert.deepEqual(getProgress(), [32, 32])
    gantt.removeTasks(['long', 'short'])
    assert.deepEqual(getProgress(), [29, 29])
  })

  test('should not show 100% until everything is finished', () => {
    gantt.updateTasks(
      new Map([
        ['build', { progress: 100 }],
        ['short', { progress: 99 }],
      ])
    )
    assert.deepEqual(getProgress(), [99, 99])
  })

  test('should be unknown without tasks', () => {
    gantt.removeTasks(['long', 'short', 'build'])
    assert.deepEqual(getProgress(), [undefined, undefined])
  })
})
