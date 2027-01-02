import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'vitest'

import type { TaskId } from '@/types'

import { CriticalPathAnalyzer } from '@/calculations'
import { DependencyGraph, TaskStore } from '@/core'
import { MS_PER_DAY } from '@/utils/date.ts'

describe('critical path of the project', () => {
  let taskStore: TaskStore
  let graph: DependencyGraph

  beforeEach(() => {
    taskStore = new TaskStore()
    graph = new DependencyGraph()
  })

  function addTask(id: TaskId, startDay: number, endDay: number, parentId: TaskId | null = null): void {
    const [startDate, endDate] = [startDay, endDay].map((day) => new Date(Date.UTC(2024, 0, day)))
    taskStore.add({ id, name: String(id), startDate, endDate, parentId })
  }

  function addSummary(id: TaskId): void {
    taskStore.add({ id, name: String(id), type: 'summary' })
  }

  function getSlackInDays(): Record<TaskId, number> {
    const taskIds = new Set(taskStore.getAll().map(({ id }) => id))
    const { taskSlack } = new CriticalPathAnalyzer(taskStore).analyze(graph, taskIds)
    return Object.fromEntries([...taskSlack].map(([id, slack]) => [id, slack / MS_PER_DAY]))
  }

  test('should compare separate chains and tasks without links with the end of the project', () => {
    addTask('walls', 1, 5)
    addTask('roof', 5, 20)
    addTask('order', 1, 3)
    addTask('deliver', 4, 8)
    addTask('paperwork', 1, 11)
    graph.add({ predecessorId: 'walls', successorId: 'roof' })
    graph.add({ predecessorId: 'order', successorId: 'deliver' })

    assert.deepEqual(getSlackInDays(), { walls: 0, roof: 0, order: 13, deliver: 12, paperwork: 9 })
  })

  test('should apply the link of a summary to its subtasks', () => {
    addSummary('planning')
    addTask('plan', 1, 4, 'planning')
    addTask('approve', 1, 6, 'planning')
    addSummary('design')
    addTask('sketch', 6, 10, 'design')
    addTask('review', 6, 8, 'design')
    graph.add({ predecessorId: 'planning', successorId: 'design' })

    assert.deepEqual(getSlackInDays(), { planning: 0, plan: 2, approve: 0, design: 0, sketch: 0, review: 2 })
  })

  test('should return negative slack for a task that overlaps the next one', () => {
    addTask('before', 1, 6)
    addSummary('phase')
    addTask('first', 4, 8, 'phase')
    addTask('second', 4, 7, 'phase')
    graph.add({ predecessorId: 'before', successorId: 'phase' })

    assert.deepEqual(getSlackInDays(), { before: -2, phase: 0, first: 0, second: 1 })
  })

  test('should take the smallest slack of subtasks for a summary', () => {
    addTask('before', 1, 3)
    addSummary('phase')
    addTask('critical', 3, 5, 'phase')
    addTask('other', 3, 7, 'phase')
    addTask('after', 5, 20)
    graph.add({ predecessorId: 'before', successorId: 'phase' })
    graph.add({ predecessorId: 'critical', successorId: 'after' })

    assert.deepEqual(getSlackInDays(), { before: 0, phase: 0, critical: 0, other: 13, after: 0 })
  })
})
