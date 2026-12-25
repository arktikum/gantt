import { allTaskIds } from '@tests/helpers/taskStore.ts'
import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import type { IDependencyInput, ITaskInput, TaskId } from '@/types/index.ts'

import { CriticalPathAnalyzer, DependencyGraph, TaskStore } from '@/index.ts'

/**
 * Generate mock tasks for performance testing
 */
function generateTasks(count: number): ITaskInput[] {
  const tasks: ITaskInput[] = []
  const baseDate = new Date('2024-01-01')

  // Create some summary tasks (10% of total)
  const summaryCount = Math.floor(count * 0.1)
  for (let i = 0; i < summaryCount; i++) {
    tasks.push({
      id: `summary-${i}`,
      name: `Summary ${i}`,
      type: 'summary',
    })
  }

  // Create regular tasks with parent relationships
  for (let i = 0; i < count - summaryCount; i++) {
    const startOffset = i % 365
    const duration = 1 + (i % 14)
    const parentIndex = i % summaryCount

    tasks.push({
      id: `task-${i}`,
      name: `Task ${i}`,
      type: 'task',
      parentId: `summary-${parentIndex}`,
      startDate: new Date(baseDate.getTime() + startOffset * 24 * 60 * 60 * 1000),
      endDate: new Date(baseDate.getTime() + (startOffset + duration) * 24 * 60 * 60 * 1000),
      progress: i % 100,
    })
  }

  return tasks
}

const SAMPLES = 10

/**
 * Fastest of several runs: a pause caused by other processes or GC only ever makes a run slower.
 * Every run needs a new analyzer because it caches the results.
 */
function measureAnalyze(taskStore: TaskStore, dependencyGraph: DependencyGraph, taskIds: ReadonlySet<TaskId>): number {
  const times = Array.from({ length: SAMPLES }, () => {
    const analyzer = new CriticalPathAnalyzer(taskStore)
    const start = performance.now()
    analyzer.analyze(dependencyGraph, taskIds)
    return performance.now() - start
  })
  return Math.min(...times)
}

/**
 * Measure execution time for getCriticalPath
 */
function measureGetCriticalPath(taskCount: number): number {
  const taskStore = new TaskStore()
  const dependencyGraph = new DependencyGraph()

  const tasks = generateTasks(taskCount)
  taskStore.addMany(tasks)

  const taskIds = new Set(tasks.map(it => it.id!))

  return measureAnalyze(taskStore, dependencyGraph, taskIds)
}

describe('Performance: GanttController.getCriticalPath()', () => {
  /**
   * Approach 1: Complexity/scaling test
   * Verifies that the algorithm scales linearly O(n), not quadratically O(n²)
   */
  test('should scale linearly with task count', () => {
    // Warm up JIT
    measureGetCriticalPath(100)

    const time1k = measureGetCriticalPath(1000)
    const time4k = measureGetCriticalPath(4000)

    const ratio = time4k / time1k

    // If O(n): 4x tasks ≈ 4x time, ratio ≈ 4
    // If O(n²): 4x tasks ≈ 16x time, ratio ≈ 16
    // Allow variance up to 8x (accounts for JIT, GC, cache effects)
    assert.ok(
      ratio < 8,
      `Scaling ratio ${ratio.toFixed(2)} suggests worse than O(n) complexity. ` +
        `1k tasks: ${time1k.toFixed(2)}ms, 4k tasks: ${time4k.toFixed(2)}ms`
    )
  })

  /**
   * Approach 2: Generous upper bound
   * Sets a threshold that any reasonable machine should meet
   */
  test('should complete 10000 tasks in reasonable time', () => {
    // Warm up JIT
    measureGetCriticalPath(100)

    const elapsed = measureGetCriticalPath(10000)

    // 5 seconds is very generous - should pass on any machine
    assert.ok(
      elapsed < 5000,
      `getCriticalPath with 10000 tasks took ${elapsed.toFixed(2)}ms, expected < 5000ms`
    )
  })

  /**
   * Approach 3: Benchmark mode
   * Reports performance metrics without failing
   * Run with: pnpm vitest run -t "benchmark"
   */
  test.skip('benchmark getCriticalPath across task counts', () => {
    const counts = [1000, 2000, 5000, 10000, 20000, 50000]
    const results: { count: number; time: number; perTask: number }[] = []

    // Warm up
    measureGetCriticalPath(100)

    for (const count of counts) {
      // Run multiple times and take average
      const runs = 3
      let totalTime = 0

      for (let i = 0; i < runs; i++) {
        totalTime += measureGetCriticalPath(count)
      }

      const avgTime = totalTime / runs
      results.push({
        count,
        time: avgTime,
        perTask: avgTime / count,
      })
    }

    // Print results table
    console.log('\n┌─────────────────────────────────────────────────────┐')
    console.log('│     getCriticalPath() Performance Benchmark        │')
    console.log('├──────────┬──────────────┬──────────────────────────┤')
    console.log('│  Tasks   │  Time (ms)   │  Per Task (µs)           │')
    console.log('├──────────┼──────────────┼──────────────────────────┤')

    for (const r of results) {
      const countStr = r.count.toString().padStart(7)
      const timeStr = r.time.toFixed(2).padStart(10)
      const perTaskStr = (r.perTask * 1000).toFixed(3).padStart(10)
      console.log(`│ ${countStr}  │ ${timeStr}   │ ${perTaskStr} µs/task       │`)
    }

    console.log('└──────────┴──────────────┴──────────────────────────┘\n')

    // Calculate scaling factor between runs
    console.log('Scaling analysis:')
    for (let i = 1; i < results.length; i++) {
      const prev = results[i - 1]!
      const curr = results[i]!
      const taskRatio = curr.count / prev.count
      const timeRatio = curr.time / prev.time
      const efficiency = timeRatio / taskRatio

      console.log(
        `  ${prev.count} → ${curr.count}: ` +
          `${taskRatio.toFixed(1)}x tasks, ${timeRatio.toFixed(2)}x time ` +
          `(efficiency: ${efficiency.toFixed(2)}, ideal: 1.00)`
      )
    }
  })
})

/**
 * Generate tasks with chain dependencies for critical path testing.
 * Creates groups of sequential chains so the dependency graph is non-trivial
 * but acyclic (valid for topological sort).
 */
function generateTasksWithDependencies(count: number): {
  tasks: ITaskInput[]
  dependencies: IDependencyInput[]
} {
  const tasks: ITaskInput[] = []
  const dependencies: IDependencyInput[] = []
  const baseDate = new Date('2024-01-01')
  const chainLength = 10

  for (let i = 0; i < count; i++) {
    const startOffset = i % 365
    const duration = 1 + (i % 14)

    tasks.push({
      id: `t-${i}`,
      name: `Task ${i}`,
      type: 'task',
      startDate: new Date(baseDate.getTime() + startOffset * 86_400_000),
      endDate: new Date(baseDate.getTime() + (startOffset + duration) * 86_400_000),
      progress: i % 100,
    })

    // Chain tasks within groups of chainLength: t0→t1→t2→...→t9, t10→t11→...
    if (i % chainLength !== 0 && i > 0) {
      dependencies.push({
        predecessorId: `t-${i - 1}`,
        successorId: `t-${i}`,
        type: 'FS',
      })
    }
  }

  return { tasks, dependencies }
}

describe('Performance: GanttController.getCriticalPath()', () => {
  test('should compute critical path for 100_000 tasks in reasonable time', () => {
    // Warm up JIT
    const warmup = generateTasksWithDependencies(1000)
    const warmupTaskStore = new TaskStore()
    const warmupDependencyGraph = new DependencyGraph()
    const warmupAnalyzer = new CriticalPathAnalyzer(warmupTaskStore, { enabled: true, slackThreshold: 0 })
    warmupTaskStore.addMany(warmup.tasks)
    warmupDependencyGraph.addMany(warmup.dependencies)
    warmupAnalyzer.analyze(warmupDependencyGraph, allTaskIds(warmupTaskStore))

    // Actual test
    const { tasks, dependencies } = generateTasksWithDependencies(100_000)
    const taskStore = new TaskStore()
    const dependencyGraph = new DependencyGraph()
    const analyzer = new CriticalPathAnalyzer(taskStore, { enabled: true, slackThreshold: 0 })

    taskStore.addMany(tasks)
    dependencyGraph.addMany(dependencies)

    const start = performance.now()
    const result = analyzer.analyze(dependencyGraph, allTaskIds(taskStore))
    const elapsed = performance.now() - start

    assert.ok(result !== null, 'Critical path result should not be null')
    assert.ok(result.criticalPath.size > 0, 'Should find tasks on critical path')
    assert.ok(
      elapsed < 5000,
      `getCriticalPath with 100k tasks took ${elapsed.toFixed(2)}ms, expected < 5000ms`
    )
  })
})
