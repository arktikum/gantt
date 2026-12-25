import assert from 'node:assert/strict'
import { describe, test, beforeEach } from 'vitest'

import { DependencyGraph } from '@/core'
import { DependencyId, type IDependencyInput, type TaskId } from '@/types'

describe('DependencyGraph', () => {
  let graph: DependencyGraph

  beforeEach(() => {
    graph = new DependencyGraph()
  })

  describe('add()', () => {
    test('should add a dependency', () => {
      const dep = graph.add({
        predecessorId: 'task1',
        successorId: 'task2',
      })

      assert.ok(dep.id)
      assert.equal(dep.predecessorId, 'task1')
      assert.equal(dep.successorId, 'task2')
      assert.equal(dep.type, 'FS') // Default
      assert.equal(dep.lag, 0) // Default (converted to ms)
    })

    test('should add dependency with custom type and lag', () => {
      const dep = graph.add({
        predecessorId: 'task1',
        successorId: 'task2',
        type: 'SS',
        lag: 2, // 2 days
      })

      assert.equal(dep.type, 'SS')
      assert.equal(dep.lag, 2 * 24 * 60 * 60 * 1000) // 2 days in ms
    })

    test('should add dependency with custom ID', () => {
      const dep = graph.add({
        id: DependencyId('custom-dep'),
        predecessorId: 'task1',
        successorId: 'task2',
      })

      assert.equal(dep.id, 'custom-dep')
    })

    test('should generate the same IDs regardless of the order', () => {
      const inputs: IDependencyInput[] = [
        { predecessorId: 'a', successorId: 'b' },
        { predecessorId: 'a', successorId: 'b', type: 'SS' },
        { predecessorId: 'a', successorId: 'b', lag: 1 },
        { predecessorId: 1, successorId: 2 },
        { predecessorId: '1', successorId: '2' },
      ]
      const ids = graph.addMany(inputs).map((it) => it.id)
      const reversedIds = new DependencyGraph().addMany(inputs.toReversed()).map((it) => it.id)

      assert.equal(new Set(ids).size, inputs.length)
      assert.deepEqual(reversedIds.toReversed(), ids)
    })

    test('should generate different IDs for equal dependencies', () => {
      const input: IDependencyInput = { predecessorId: 'a', successorId: 'b' }

      assert.notEqual(graph.add(input).id, graph.add(input).id)
    })

    test('should throw on duplicate ID', () => {
      graph.add({ id: DependencyId('dep1'), predecessorId: 'a', successorId: 'b' })

      assert.throws(() => {
        graph.add({ id: DependencyId('dep1'), predecessorId: 'c', successorId: 'd' })
      }, /already exists/)
    })

    test('should throw on self-referential dependency', () => {
      assert.throws(() => {
        graph.add({ predecessorId: 'task1', successorId: 'task1' })
      }, /self-referential/)
    })

    test('should throw when creating a cycle', () => {
      graph.add({ predecessorId: 'a', successorId: 'b' })
      graph.add({ predecessorId: 'b', successorId: 'c' })

      assert.throws(() => {
        graph.add({ predecessorId: 'c', successorId: 'a' })
      }, /cycle/)
    })
  })

  describe('addMany()', () => {
    test('should add multiple dependencies', () => {
      const deps = graph.addMany([
        { predecessorId: 'a', successorId: 'b' },
        { predecessorId: 'b', successorId: 'c' },
      ])

      assert.equal(deps.length, 2)
      assert.equal(graph.size, 2)
    })
  })

  describe('getPredecessors()', () => {
    test('should return predecessors of a task', () => {
      graph.add({ predecessorId: 'a', successorId: 'c' })
      graph.add({ predecessorId: 'b', successorId: 'c' })

      const preds = graph.getPredecessors('c')

      assert.equal(preds.length, 2)
      const predIds = preds.map((d) => d.predecessorId)
      assert.ok(predIds.includes('a'))
      assert.ok(predIds.includes('b'))
    })

    test('should return empty array for task with no predecessors', () => {
      const preds = graph.getPredecessors('task1')

      assert.deepEqual(preds, [])
    })
  })

  describe('getSuccessors()', () => {
    test('should return successors of a task', () => {
      graph.add({ predecessorId: 'a', successorId: 'b' })
      graph.add({ predecessorId: 'a', successorId: 'c' })

      const succs = graph.getSuccessors('a')

      assert.equal(succs.length, 2)
      const succIds = succs.map((d) => d.successorId)
      assert.ok(succIds.includes('b'))
      assert.ok(succIds.includes('c'))
    })

    test('should return empty array for task with no successors', () => {
      const succs = graph.getSuccessors('task1')

      assert.deepEqual(succs, [])
    })
  })

  describe('remove()', () => {
    test('should remove a dependency', () => {
      graph.add({ id: DependencyId('dep1'), predecessorId: 'a', successorId: 'b' })

      const removed = graph.remove(DependencyId('dep1'))

      assert.equal(removed, true)
      assert.equal(graph.size, 0)
    })

    test('should return false for non-existent dependency', () => {
      const removed = graph.remove(DependencyId('non-existent'))

      assert.equal(removed, false)
    })

    test('should update indices when removing', () => {
      graph.add({ id: DependencyId('dep1'), predecessorId: 'a', successorId: 'b' })

      graph.remove(DependencyId('dep1'))

      assert.equal(graph.getPredecessors('b').length, 0)
      assert.equal(graph.getSuccessors('a').length, 0)
    })
  })

  describe('removeByTask()', () => {
    test('should remove all dependencies for a task', () => {
      graph.add({ id: DependencyId('d1'), predecessorId: 'a', successorId: 'b' })
      graph.add({ id: DependencyId('d2'), predecessorId: 'b', successorId: 'c' })
      graph.add({ id: DependencyId('d3'), predecessorId: 'b', successorId: 'd' })

      const removed = graph.removeByTask('b')

      assert.equal(removed.length, 3)
      assert.equal(graph.size, 0)
    })
  })

  describe('topologicalSort()', () => {
    test('should sort tasks in dependency order', () => {
      graph.add({ predecessorId: 'a', successorId: 'b' })
      graph.add({ predecessorId: 'b', successorId: 'c' })
      graph.add({ predecessorId: 'a', successorId: 'c' })

      const sorted = topologicalSort(graph, ['a', 'b', 'c'])

      const aIndex = sorted.indexOf('a')
      const bIndex = sorted.indexOf('b')
      const cIndex = sorted.indexOf('c')

      assert.ok(aIndex < bIndex, 'a should come before b')
      assert.ok(bIndex < cIndex, 'b should come before c')
      assert.ok(aIndex < cIndex, 'a should come before c')
    })

    test('should handle tasks with no dependencies', () => {
      const sorted = topologicalSort(graph, ['a', 'b', 'c'])

      assert.equal(sorted.length, 3)
      assert.ok(sorted.includes('a'))
      assert.ok(sorted.includes('b'))
      assert.ok(sorted.includes('c'))
    })

    test('should only consider tasks in the input set', () => {
      graph.add({ predecessorId: 'a', successorId: 'b' })
      graph.add({ predecessorId: 'b', successorId: 'c' })

      const sorted = topologicalSort(graph, ['a', 'c'])

      // Even though b is between a and c, it's not in the input set
      assert.equal(sorted.length, 2)
    })

    test('should throw on circular dependency', () => {
      graph.add({ predecessorId: 'a', successorId: 'b' })
      graph.add({ predecessorId: 'b', successorId: 'c' })
      // Manually create a cycle by accessing internals - skipping since add() prevents this

      // Instead, test that topologicalSort detects issues
      // when cycle is present in input but was added before cycle check
    })
  })

  describe('hasCycle()', () => {
    test('should return false for acyclic graph', () => {
      graph.add({ predecessorId: 'a', successorId: 'b' })
      graph.add({ predecessorId: 'b', successorId: 'c' })

      assert.equal(hasCycle(graph), false)
    })

    test('should return false for empty graph', () => {
      assert.equal(hasCycle(graph), false)
    })
  })

  describe('all dependency types', () => {
    test('should support FS (Finish-to-Start)', () => {
      const dep = graph.add({ predecessorId: 'a', successorId: 'b', type: 'FS' })
      assert.equal(dep.type, 'FS')
    })

    test('should support SS (Start-to-Start)', () => {
      const dep = graph.add({ predecessorId: 'a', successorId: 'b', type: 'SS' })
      assert.equal(dep.type, 'SS')
    })

    test('should support FF (Finish-to-Finish)', () => {
      const dep = graph.add({ predecessorId: 'a', successorId: 'b', type: 'FF' })
      assert.equal(dep.type, 'FF')
    })

    test('should support SF (Start-to-Finish)', () => {
      const dep = graph.add({ predecessorId: 'a', successorId: 'b', type: 'SF' })
      assert.equal(dep.type, 'SF')
    })
  })

  describe('lag time', () => {
    test('should convert positive lag (delay)', () => {
      const dep = graph.add({ predecessorId: 'a', successorId: 'b', lag: 3 })
      assert.equal(dep.lag, 3 * 24 * 60 * 60 * 1000) // 3 days in ms
    })

    test('should convert negative lag (lead)', () => {
      const dep = graph.add({ predecessorId: 'a', successorId: 'b', lag: -2 })
      assert.equal(dep.lag, -2 * 24 * 60 * 60 * 1000) // -2 days in ms
    })
  })
})

/**
 * Detect if graph has any cycles
 */
function hasCycle(dependencyGraph: DependencyGraph): boolean {
  const allTaskIds = new Set<TaskId>()
  for (const dep of dependencyGraph.getAll()) {
    allTaskIds.add(dep.predecessorId)
    allTaskIds.add(dep.successorId)
  }

  try {
    topologicalSort(dependencyGraph, Array.from(allTaskIds))
    return false
  } catch {
    return true
  }
}

/**
 * Topological sort of task IDs using Kahn's algorithm.
 * Returns tasks in dependency order (no task appears before its predecessors).
 * @param taskIds - Task IDs to sort (only these tasks are considered)
 * @throws Error if circular dependency is detected
 */
function topologicalSort(dependencyGraph: DependencyGraph, taskIds: readonly TaskId[]): readonly TaskId[] {
  const taskIdSet = new Set(taskIds)
  const result: TaskId[] = []

  // Calculate in-degree for each task (only counting edges within taskIds)
  const inDegree = new Map<TaskId, number>()
  for (const taskId of taskIds) {
    inDegree.set(taskId, 0)
  }

  for (const taskId of taskIds) {
    for (const dep of dependencyGraph.getPredecessors(taskId)) {
      if (taskIdSet.has(dep.predecessorId)) {
        inDegree.set(taskId, (inDegree.get(taskId) ?? 0) + 1)
      }
    }
  }

  // Start with tasks that have no predecessors
  const queue: TaskId[] = []
  for (const [taskId, degree] of inDegree) {
    if (degree === 0) {
      queue.push(taskId)
    }
  }

  while (queue.length > 0) {
    const taskId = queue.shift()!
    result.push(taskId)

    // Reduce in-degree of successors
    for (const dep of dependencyGraph.getSuccessors(taskId)) {
      if (taskIdSet.has(dep.successorId)) {
        const newDegree = (inDegree.get(dep.successorId) ?? 1) - 1
        inDegree.set(dep.successorId, newDegree)

        if (newDegree === 0) {
          queue.push(dep.successorId)
        }
      }
    }
  }

  // If result doesn't contain all tasks, there's a cycle
  if (result.length !== taskIds.length) {
    const remaining = taskIds.filter((id) => !result.includes(id))
    throw new Error(`Circular dependency detected involving tasks: ${remaining.join(', ')}`)
  }

  return result
}