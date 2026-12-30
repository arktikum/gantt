import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'vitest'

import type { TaskId } from '@/types'

import { CriticalPathAnalyzer, ICriticalPathResult, WorkingCalendar } from '@/calculations'
import { DependencyGraph, TaskStore } from '@/core'

describe('CriticalPathAnalyzer', () => {
  let analyzer: CriticalPathAnalyzer
  let graph: DependencyGraph
  let taskStore: TaskStore

  const MS_PER_DAY = 24 * 60 * 60 * 1000

  function addTiming(id: TaskId, startDays: number, durationDays: number): void {
    const startDate = new Date(Date.UTC(2024, 0, 1 + startDays))
    const endDate = new Date(startDate.getTime() + durationDays * MS_PER_DAY)
    taskStore.add({ id, name: String(id), startDate, endDate })
  }

  beforeEach(() => {
    taskStore = new TaskStore()
    analyzer = new CriticalPathAnalyzer(taskStore, { enabled: true, slackThreshold: 0 })
    graph = new DependencyGraph()
  })

  describe('analyze() - basic scenarios', () => {
    test('should handle empty task list', () => {
      const result = analyzer.analyze(graph, new Set([]))

      assert.equal(result.criticalPath.size, 0)
    })

    test('should identify critical path in linear chain', () => {
      // A -> B -> C (all on critical path)
      addTiming('a', 0, 3)
      addTiming('b', 3, 4)
      addTiming('c', 7, 2)

      graph.add({ predecessorId: 'a', successorId: 'b', type: 'FS' })
      graph.add({ predecessorId: 'b', successorId: 'c', type: 'FS' })

      const result = analyzer.analyze(graph, new Set(['a', 'b', 'c']))

      assert.equal(result.criticalPath.size, 3)
      assert.ok(result.criticalPath.has('a'))
      assert.ok(result.criticalPath.has('b'))
      assert.ok(result.criticalPath.has('c'))
    })

    test('should not depend on the order tasks are given in', () => {
      // The group is keyed by 'a', so starting from 'b' must still resolve the group.
      addTiming('a', 0, 3)
      addTiming('b', 3, 4)

      graph.add({ predecessorId: 'a', successorId: 'b', type: 'FS' })

      const result = analyzer.analyze(graph, new Set(['b', 'a']))

      assert.deepEqual([...result.criticalPath].sort(), ['a', 'b'])
    })

    test('should handle task id 0 as the group root', () => {
      addTiming(0, 0, 3)
      addTiming(1, 3, 4)

      graph.add({ predecessorId: 0, successorId: 1, type: 'FS' })

      const result = analyzer.analyze(graph, new Set([0, 1]))

      assert.equal(result.criticalPath.size, 2)
      assert.ok(result.criticalPath.has(0))
      assert.ok(result.criticalPath.has(1))
    })

    test('should identify critical path with parallel tasks', () => {
      // A -> B (3 days)
      // A -> C (5 days) <- critical
      // Both -> D
      addTiming('a', 0, 2)
      addTiming('b', 2, 3)
      addTiming('c', 2, 5)
      addTiming('d', 7, 2)

      graph.add({ predecessorId: 'a', successorId: 'b', type: 'FS' })
      graph.add({ predecessorId: 'a', successorId: 'c', type: 'FS' })
      graph.add({ predecessorId: 'b', successorId: 'd', type: 'FS' })
      graph.add({ predecessorId: 'c', successorId: 'd', type: 'FS' })

      const result = analyzer.analyze(graph, new Set(['a', 'b', 'c', 'd']))

      // Critical path: A -> C -> D
      assert.ok(result.criticalPath.has('a'))
      assert.ok(result.criticalPath.has('c'))
      assert.ok(result.criticalPath.has('d'))

      // B has slack
      const bSlack = result.taskSlack.get('b')
      assert.ok(bSlack !== undefined && bSlack > 0, 'B should have slack')
    })
  })

  describe('analyze() - slack calculation', () => {
    test('should calculate zero slack for critical tasks', () => {
      addTiming('a', 0, 5)
      addTiming('b', 5, 3)
      graph.add({ predecessorId: 'a', successorId: 'b', type: 'FS' })

      const result = analyzer.analyze(graph, new Set(['a', 'b']))

      assert.equal(result.taskSlack.get('a'), 0)
      assert.equal(result.taskSlack.get('b'), 0)
    })

    test('should calculate positive slack for non-critical tasks', () => {
      // A -> C (10 days total)
      // B parallel (3 days) should have 7 days slack
      addTiming('a', 0, 5)
      addTiming('b', 0, 3)
      addTiming('c', 5, 5)

      graph.add({ predecessorId: 'a', successorId: 'c', type: 'FS' })
      graph.add({ predecessorId: 'b', successorId: 'c', type: 'FS' })

      const result = analyzer.analyze(graph, new Set(['a', 'b', 'c']))

      const bSlack = result.taskSlack.get('b')
      assert.ok(bSlack !== undefined && bSlack > 0)
    })
  })

  describe('analyze() - dependency types', () => {
    test('should handle Finish-to-Start (FS)', () => {
      addTiming('a', 0, 3)
      addTiming('b', 3, 2)
      graph.add({ predecessorId: 'a', successorId: 'b', type: 'FS' })

      const result = analyzer.analyze(graph, new Set(['a', 'b']))

      // B should start after A finishes
      const bES = result.earliest.get('b')?.startDate
      const aEF = result.earliest.get('a')?.endDate
      assert.ok(bES && aEF && bES >= aEF)
    })

    test('should handle Start-to-Start (SS)', () => {
      addTiming('a', 0, 5)
      addTiming('b', 0, 3)
      graph.add({ predecessorId: 'a', successorId: 'b', type: 'SS' })

      const result = analyzer.analyze(graph, new Set(['a', 'b']))

      // B can start when A starts
      const bES = result.earliest.get('b')?.startDate
      const aES = result.earliest.get('a')?.startDate
      assert.ok(bES && aES && bES.getTime() === aES.getTime())
    })
  })

  describe('analyze() - lag time', () => {
    test('should apply positive lag (delay)', () => {
      addTiming('a', 0, 3)
      addTiming('b', 5, 2) // Starts 2 days after A ends (lag = 2)
      graph.add({ predecessorId: 'a', successorId: 'b', type: 'FS', lag: 2 })

      const result = analyzer.analyze(graph, new Set(['a', 'b']))

      const bES = result.earliest.get('b')?.startDate
      const aEF = result.earliest.get('a')?.endDate

      assert.ok(bES && aEF)
      // B should start 2 days after A finishes
      const expectedBStart = new Date(aEF.getTime() + 2 * MS_PER_DAY)
      assert.ok(bES.getTime() >= expectedBStart.getTime())
    })
  })

  describe('getTasksWithSlack()', () => {
    test('should return tasks within slack threshold', () => {
      addTiming('a', 0, 5)
      addTiming('b', 0, 3)
      addTiming('c', 5, 3)
      graph.add({ predecessorId: 'a', successorId: 'c', type: 'FS' })
      graph.add({ predecessorId: 'b', successorId: 'c', type: 'FS' })

      const result = analyzer.analyze(graph, new Set(['a', 'b', 'c']))

      // Get tasks with slack <= 1 day
      const tasksWithLowSlack: TaskId[] = []
      for (const [taskId, slack] of result.taskSlack) {
        if (slack <= MS_PER_DAY) {
          tasksWithLowSlack.push(taskId)
        }
      }
      assert.ok(tasksWithLowSlack.includes('a'))
      assert.ok(tasksWithLowSlack.includes('c'))
    })
  })

  describe('getCriticalDependencies()', () => {
    test('should return dependencies between critical tasks', () => {
      addTiming('a', 0, 3)
      addTiming('b', 3, 4)
      addTiming('c', 7, 2)
      graph.add({ predecessorId: 'a', successorId: 'b', type: 'FS' })
      graph.add({ predecessorId: 'b', successorId: 'c', type: 'FS' })

      const result = analyzer.analyze(graph, new Set(['a', 'b', 'c']))
      const criticalDeps = getCriticalDependencies(result, graph)

      assert.equal(criticalDeps.length, 2)
      assert.ok(criticalDeps.some((d) => d.predecessorId === 'a' && d.successorId === 'b'))
      assert.ok(criticalDeps.some((d) => d.predecessorId === 'b' && d.successorId === 'c'))
    })

    function getCriticalDependencies(
      result: ICriticalPathResult,
      dependencyGraph: DependencyGraph
    ): readonly { predecessorId: TaskId; successorId: TaskId }[] {
      const criticalDeps: { predecessorId: TaskId; successorId: TaskId }[] = []
      const criticalSet = new Set(result.criticalPath)

      for (const taskId of result.criticalPath) {
        const successors = dependencyGraph.getSuccessors(taskId)
        for (const dep of successors) {
          if (criticalSet.has(dep.successorId)) {
            criticalDeps.push({
              predecessorId: dep.predecessorId,
              successorId: dep.successorId,
            })
          }
        }
      }

      return criticalDeps
    }
  })

  describe('configuration', () => {
    test('should respect slackThreshold', () => {
      analyzer = new CriticalPathAnalyzer(taskStore, { slackThreshold: MS_PER_DAY })

      addTiming('a', 0, 5)
      addTiming('b', 0, 4) // 1 day slack
      addTiming('c', 5, 3)
      graph.add({ predecessorId: 'a', successorId: 'c', type: 'FS' })
      graph.add({ predecessorId: 'b', successorId: 'c', type: 'FS' })

      const result = analyzer.analyze(graph, new Set(['a', 'b', 'c']))

      // B should be on critical path due to slack threshold
      assert.ok(result.criticalPath.has('b'))
    })
  })

  describe('analyze() - days off', () => {
    // 5 January 2024 is a Friday, and 8 January is a holiday
    const calendar = new WorkingCalendar({ workingDays: [1, 2, 3, 4, 5], holidays: [new Date('2024-01-08')] })

    beforeEach(() => {
      analyzer = new CriticalPathAnalyzer(taskStore, {}, calendar)
    })

    function addTask(id: TaskId, startDate: string, endDate: string): void {
      taskStore.add({ id, name: String(id), startDate, endDate })
    }

    test('should not count days off between tasks as slack', () => {
      addTask('a', '2024-01-04', '2024-01-06')
      addTask('b', '2024-01-09', '2024-01-11')
      graph.add({ predecessorId: 'a', successorId: 'b', type: 'FS' })

      const result = analyzer.analyze(graph, new Set(['a', 'b']))

      assert.deepEqual([...result.criticalPath], ['a', 'b'])
      assert.deepEqual(result.latest.get('a'), taskStore.getTaskDates('a'))
      assert.deepEqual(result.latest.get('b'), taskStore.getTaskDates('b'))
    })

    test('should measure slack in working time', () => {
      addTask('a', '2024-01-04', '2024-01-11')
      addTask('b', '2024-01-04', '2024-01-05')
      addTask('c', '2024-01-11', '2024-01-12')
      graph.add({ predecessorId: 'a', successorId: 'c', type: 'FS' })
      graph.add({ predecessorId: 'b', successorId: 'c', type: 'FS' })

      const result = analyzer.analyze(graph, new Set(['a', 'b', 'c']))

      // Friday, Tuesday and Wednesday
      assert.equal(result.taskSlack.get('b'), 3 * MS_PER_DAY)
    })

    test('should skip days off in a lag', () => {
      addTask('a', '2024-01-04', '2024-01-05')
      addTask('b', '2024-01-10', '2024-01-11')
      graph.add({ predecessorId: 'a', successorId: 'b', type: 'FS', lag: 2 })

      const result = analyzer.analyze(graph, new Set(['a', 'b']))

      assert.deepEqual([...result.criticalPath], ['a', 'b'])
      assert.equal(result.delayed.size, 0)
    })

    test('should keep milestones as a single point', () => {
      addTask('a', '2024-01-04', '2024-01-06')
      taskStore.add({ id: 'm', name: 'm', type: 'milestone', startDate: '2024-01-09' })
      graph.add({ predecessorId: 'a', successorId: 'm', type: 'FS' })

      const result = analyzer.analyze(graph, new Set(['a', 'm']))

      assert.deepEqual([...result.criticalPath], ['a', 'm'])
      assert.deepEqual(result.earliest.get('m'), taskStore.getTaskDates('m'))
    })
  })

  describe('analyze() - late dates calculation', () => {
    test('SS dependency: predecessor determining project end should be critical', () => {
      // A: 5 days (day 0-5), determines project end
      // B: 3 days (day 0-3), constrained by SS from A
      // A -> B (SS): B must start when A starts
      //
      // A is on the longest path and determines projectEnd, so A should be critical.
      // B can slide later without affecting projectEnd, so B has slack.
      addTiming('a', 0, 5)
      addTiming('b', 0, 3)
      graph.add({ predecessorId: 'a', successorId: 'b', type: 'SS' })

      const result = analyzer.analyze(graph, new Set(['a', 'b']))

      // A determines project end, so A must be critical (slack = 0)
      assert.equal(result.taskSlack.get('a'), 0, 'A should have zero slack (critical)')
      assert.ok(result.criticalPath.has('a'), 'A should be on critical path')

      // B has slack because it can finish later without affecting project end
      const bSlack = result.taskSlack.get('b')
      assert.ok(bSlack !== undefined && bSlack > 0, 'B should have positive slack')
    })

    test('SF dependency: predecessor determining project end should be critical', () => {
      // A: 5 days (day 0-5), determines project end
      // B: 3 days, constrained by SF from A (B finishes when A starts)
      // A -> B (SF): B must finish when A starts
      addTiming('a', 0, 5)
      addTiming('b', 0, 3)
      graph.add({ predecessorId: 'a', successorId: 'b', type: 'SF' })

      const result = analyzer.analyze(graph, new Set(['a', 'b']))

      // A determines project end, so A must be critical
      assert.equal(result.taskSlack.get('a'), 0, 'A should have zero slack (critical)')
      assert.ok(result.criticalPath.has('a'), 'A should be on critical path')
    })

    test('SS dependency with longer successor should have correct critical path', () => {
      // A: 3 days (day 0-3)
      // B: 5 days (day 0-5), constrained by SS from A, determines project end
      // A -> B (SS): B must start when A starts
      //
      // B is on the longest path and determines projectEnd, so B should be critical.
      // A can slide later (up to 2 days) without affecting B's start.
      addTiming('a', 0, 3)
      addTiming('b', 0, 5)
      graph.add({ predecessorId: 'a', successorId: 'b', type: 'SS' })

      const result = analyzer.analyze(graph, new Set(['a', 'b']))

      // B determines project end, so B must be critical
      assert.equal(result.taskSlack.get('b'), 0, 'B should have zero slack (critical)')
      assert.ok(result.criticalPath.has('b'), 'B should be on critical path')

      // A has slack because it can start later without affecting when B starts
      // (SS only requires A starts before or when B starts, not that A finishes before B)
      // But wait - SS means B must start AFTER A starts. So A must start at day 0 for B to start at day 0.
      // A should also be critical in this case.
      assert.equal(result.taskSlack.get('a'), 0, 'A should have zero slack (critical)')
    })
  })
})
