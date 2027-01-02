import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'vitest'

import type { IDependencyInput, ITaskUpdate } from '@/types'

import { GanttController } from '@/controller'
import { DependencyGraph, TaskStore } from '@/core'
import { bindHistory, bindToHistory, createHistory, IBoundHistory, IWritableHistory } from '@/history'
import { scheduleTasks } from '@/scheduling'

describe('bindHistory()', () => {
  let taskStore: TaskStore
  let dependencyGraph: DependencyGraph
  let gantt: GanttController
  let history: IBoundHistory

  const snapshot = () => ({
    tasks: taskStore.getAll(),
    visible: Array.from({ length: taskStore.visibleSize }, (_, i) => taskStore.getAt(i)),
    dependencies: dependencyGraph.getAll().toSorted((a, b) => a.id.localeCompare(b.id)),
  })

  const assertUndoRedo = (act: () => void) => {
    const before = snapshot()
    act()
    const after = snapshot()
    assert.notDeepEqual(after, before)

    for (let i = 0; i < 2; i++) {
      assert.equal(history.back(), true)
      assert.deepEqual(snapshot(), before)
      assert.equal(history.back(), false)
      assert.equal(history.forward(), true)
      assert.deepEqual(snapshot(), after)
      assert.equal(history.forward(), false)
    }
  }

  beforeEach(() => {
    taskStore = new TaskStore()
    dependencyGraph = new DependencyGraph()
    gantt = new GanttController({ taskStore, dependencyGraph })
    gantt.addTasks([
      { id: 'p', name: 'P', type: 'summary' },
      { id: 'c1', name: 'C1', parentId: 'p', startDate: '2024-01-01', endDate: '2024-01-03' },
      { id: 'c2', name: 'C2', parentId: 'p', startDate: '2024-01-03', endDate: '2024-01-05', progress: 30 },
      { id: 'a', name: 'A', startDate: '2024-01-05', endDate: '2024-01-07', finished: true },
      { id: 'm', name: 'M', type: 'milestone', startDate: '2024-01-08' },
    ])
    gantt.addDependencies([
      { predecessorId: 'c1', successorId: 'a', type: 'SS', lag: 2 },
      { predecessorId: 'a', successorId: 'm' },
    ])
    history = bindHistory(gantt)
  })

  test('should do nothing when history is empty', () => {
    assert.equal(history.back(), false)
    assert.equal(history.forward(), false)
  })

  test('should undo and redo task updates', () => {
    assertUndoRedo(() =>
      gantt.updateTask('a', { name: 'New', startDate: '2024-02-01', endDate: '2024-02-02', categoryId: 'x' })
    )
  })

  test('should undo and redo custom properties', () => {
    assertUndoRedo(() => gantt.updateTask('a', { properties: { cost: 100 } }))
  })

  test('should undo and redo a deadline', () => {
    assertUndoRedo(() => gantt.updateTask('a', { deadline: '2024-02-01' }))
  })

  test('should undo and redo only the changed fields', () => {
    const updates: ITaskUpdate[] = []
    gantt.updateTask('a', { name: 'New', startDate: '2024-01-06', endDate: '2024-01-07', categoryId: 'x' })
    const updateTasks = gantt.updateTasks.bind(gantt)
    gantt.updateTasks = (changes) => {
      updates.push(...changes.values())
      return updateTasks(changes)
    }

    history.back()
    history.forward()

    assert.deepEqual(updates, [
      { name: 'A', startDate: new Date('2024-01-05'), categoryId: null },
      { name: 'New', startDate: new Date('2024-01-06'), categoryId: 'x' },
    ])
  })

  test('should undo and redo milestone move', () => {
    assertUndoRedo(() => gantt.updateTask('m', { startDate: '2024-02-01' }))
  })

  test.each([
    ['a', 'milestone'],
    ['a', 'summary'],
    ['m', 'task'],
    ['m', 'summary'],
    ['p', 'task'],
    ['p', 'milestone'],
  ] as const)('should undo and redo changing the type of %s to %s', (id, type) => {
    assertUndoRedo(() => gantt.updateTask(id, { type }))
  })

  test('should undo and redo position change', () => {
    assertUndoRedo(() => gantt.moveTask('c1', null, 'a'))
  })

  test('should undo and redo moving a subtree to the end', () => {
    assertUndoRedo(() => gantt.moveTask('p', null, 'm'))
  })

  test('should undo and redo adding a task in the middle', () => {
    assertUndoRedo(() => gantt.addTaskAfter({ name: 'New', parentId: 'p' }, 'c1'))
  })

  test('should undo and redo removal of a subtree with dependencies', () => {
    assertUndoRedo(() => gantt.removeTask('p'))
  })

  test('should undo and redo removal of several tasks in arbitrary order', () => {
    assertUndoRedo(() => gantt.removeTasks(['a', 'c1', 'p']))
  })

  test('should undo and redo removal of the first child', () => {
    assertUndoRedo(() => gantt.removeTask('c1'))
  })

  test('should undo and redo removal of a task in the middle', () => {
    assertUndoRedo(() => gantt.removeTask('a'))
  })

  test('should undo and redo adding several tasks in different places', () => {
    assertUndoRedo(() =>
      gantt.addTasksAfter([
        { input: { id: 's', name: 'S', type: 'summary' }, afterId: 'p' },
        { input: { id: 's1', name: 'S1', parentId: 's' }, afterId: null },
        { input: { id: 's2', name: 'S2', parentId: 's' }, afterId: 's1' },
        { input: { name: 'New', parentId: 'p' }, afterId: 'c1' },
      ])
    )
  })

  test('should keep tasks hidden by the filter after undoing a removal', () => {
    taskStore.clear()
    taskStore.addMany([
      { id: 'group', name: 'Group', type: 'summary' },
      { id: 'match', name: 'Match', parentId: 'group' },
      { id: 'hidden', name: 'Hidden', parentId: 'group' },
    ])
    gantt.setFilter(({ id }) => id === 'match')

    assertUndoRedo(() => gantt.removeTask('group'))

    history.back()
    assert.deepEqual(snapshot().visible, ['group', 'match'])
    assert.equal(gantt.matchingTaskCount, 1)
  })

  test('should restore a removed subtree with a single event', () => {
    gantt.removeTask('p')
    let count = 0
    gantt.on('tasks:added', () => count++)

    history.back()

    assert.equal(count, 1)
  })

  test('should undo and redo adding a task first', () => {
    assertUndoRedo(() => gantt.addTaskAfter({ name: 'New', parentId: 'p' }, null))
  })

  test('should undo and redo dependency changes', () => {
    assertUndoRedo(() => gantt.addDependency({ predecessorId: 'c2', successorId: 'm', lag: 1 }))
    history.back()
    assertUndoRedo(() => gantt.removeDependency(dependencyGraph.getAll()[0]!.id))
  })

  test('should walk through several actions', () => {
    const states = [snapshot()]
    const actions = [
      () => gantt.addTask({ id: 'n', name: 'N' }),
      () => gantt.addDependency({ predecessorId: 'm', successorId: 'n' }),
      () => gantt.moveTask('n', 'p', 'c2'),
      () => gantt.updateTask('n', { name: 'Renamed' }),
      () => gantt.removeTask('p'),
    ]
    for (const act of actions) {
      act()
      states.push(snapshot())
    }

    for (const state of states.slice(0, -1).toReversed()) {
      history.back()
      assert.deepEqual(snapshot(), state)
    }
    for (const state of states.slice(1)) {
      history.forward()
      assert.deepEqual(snapshot(), state)
    }
  })

  test('should merge updates of the same task in a row into one action', () => {
    assertUndoRedo(() => {
      for (let day = 10; day < 20; day++) {
        gantt.updateTask('a', { startDate: `2024-01-${day}`, endDate: `2024-01-${day + 2}` })
      }
    })
  })

  test('should not merge updates separated by another action', () => {
    gantt.updateTask('a', { progress: 10 })
    gantt.updateTask('m', { name: 'Renamed' })
    gantt.updateTask('a', { progress: 20 })

    history.back()

    assert.deepEqual(taskStore.get('a'), { ...taskStore.get('a'), progress: 10 })
  })

  test('should not record moves to the same position', () => {
    gantt.moveTask('a', null, 'p')

    assert.equal(history.back(), false)
  })

  test('should undo and redo a batch as one action', () => {
    assertUndoRedo(() =>
      gantt.batch(() => {
        gantt.addTaskAfter({ id: 'group', name: 'Group', type: 'summary' }, 'a')
        gantt.batch(() => {
          gantt.moveTask('c1', 'group', null)
          gantt.moveTask('c2', 'group', 'c1')
        })
        gantt.updateTask('p', { type: 'task' })
        gantt.removeTask('m')
      })
    )
  })

  test('should record the changes made before a batch failed', () => {
    assertUndoRedo(() =>
      assert.throws(() =>
        gantt.batch(() => {
          gantt.updateTask('a', { name: 'New' })
          gantt.addTask({ id: 'a', name: 'Duplicate' })
        })
      )
    )
    gantt.updateTask('a', { progress: 10 })
    history.back()
    assert.equal(taskStore.get('a')?.name, 'New')
  })

  test('should not merge a batch with other updates', () => {
    gantt.updateTask('a', { progress: 10 })
    gantt.batch(() => gantt.updateTask('a', { progress: 20 }))
    gantt.updateTask('a', { progress: 30 })

    assert.deepEqual([history.back(), history.back(), history.back(), history.back()], [true, true, true, false])
  })

  test('should not record an empty batch', () => {
    gantt.batch(() => {})

    assert.equal(history.back(), false)
  })

  test('should drop undone actions after a new one', () => {
    gantt.updateTask('a', { name: 'First' })
    history.back()
    gantt.updateTask('a', { name: 'Second' })

    assert.equal(history.forward(), false)
    history.back()
    assert.equal(taskStore.get('a')?.name, 'A')
  })

  test('should drop undone actions after a merged update', () => {
    gantt.updateTask('a', { progress: 10 })
    gantt.moveTask('a', null, 'm')
    history.back()
    gantt.updateTask('a', { progress: 20 })

    assert.equal(history.forward(), false)
    history.back()
    assert.deepEqual(taskStore.get('a'), { ...taskStore.get('a'), progress: 0 })
  })

  test('should merge progress updates in a row into one action', () => {
    assertUndoRedo(() => {
      for (let progress = 10; progress <= 60; progress++) {
        gantt.updateTask('a', { progress })
      }
    })
  })

  test('should merge milestone date updates in a row into one action', () => {
    assertUndoRedo(() => {
      gantt.updateTask('m', { startDate: '2024-02-01' })
      gantt.updateTask('m', { startDate: '2024-02-02' })
    })
  })

  test('should not merge updates of different kinds', () => {
    const states = [snapshot()]
    const updates: ITaskUpdate[] = [
      { name: 'First' },
      { name: 'Second' },
      { startDate: '2024-02-01', endDate: '2024-02-03' },
      { progress: 50 },
      { finished: false },
      { finished: true },
    ]
    for (const update of updates) {
      gantt.updateTask('a', update)
      states.push(snapshot())
    }

    for (const state of states.slice(0, -1).toReversed()) {
      assert.equal(history.back(), true)
      assert.deepEqual(snapshot(), state)
    }
    assert.equal(history.back(), false)
  })

  test('should not merge date updates of different tasks', () => {
    gantt.updateTask('a', { startDate: '2024-01-06' })
    gantt.updateTask('c1', { startDate: '2024-01-02' })

    assert.deepEqual([history.back(), history.back(), history.back()], [true, true, false])
  })

  test('should stop recording after dispose', () => {
    history.dispose()
    gantt.removeTask('a')

    assert.equal(history.back(), false)
  })

  test('should apply recorded actions to another controller', () => {
    const shared = createHistory<GanttController>()
    const createController = (name: string) => {
      const store = new TaskStore()
      const controller = new GanttController({ taskStore: store, dependencyGraph: new DependencyGraph() })
      controller.addTask({ id: 'a', name })
      return { store, controller }
    }

    const first = createController('A')
    const firstBinding = bindToHistory(first.controller, shared)
    first.controller.updateTask('a', { name: 'B' })
    firstBinding.dispose()

    const second = createController('B')
    const secondBinding = bindToHistory(second.controller, shared)

    assert.equal(secondBinding.back(), true)
    assert.equal(second.store.get('a')?.name, 'A')
    assert.equal(first.store.get('a')?.name, 'B')
  })

  describe('dependencies in a recreated controller', () => {
    const ab = { predecessorId: 'a', successorId: 'b' }
    const bc = { predecessorId: 'b', successorId: 'c' }
    const cd = { predecessorId: 'c', successorId: 'd' }

    const open = (shared: IWritableHistory<GanttController>, dependencies: IDependencyInput[]) => {
      const graph = new DependencyGraph()
      const controller = new GanttController({ taskStore: new TaskStore(), dependencyGraph: graph })
      controller.addTasks(['a', 'b', 'c', 'd'].map((id) => ({ id, name: id })))
      controller.addDependencies(dependencies)
      const links = () => graph.getAll().map((it) => `${it.predecessorId}${it.successorId}`)
      return { controller, graph, links, binding: bindToHistory(controller, shared) }
    }

    test('should undo and redo adding the same dependency', () => {
      const shared = createHistory<GanttController>()
      const first = open(shared, [ab, bc])
      first.controller.addDependency(cd)
      first.binding.dispose()

      const second = open(shared, [cd, bc, ab])
      second.binding.back()
      assert.deepEqual(second.links(), ['bc', 'ab'])
      second.binding.forward()
      assert.deepEqual(second.links(), ['bc', 'ab', 'cd'])
    })

    test('should undo and redo removing the same dependency', () => {
      const shared = createHistory<GanttController>()
      const first = open(shared, [ab, bc, cd])
      first.controller.removeDependency(first.graph.getAll()[0]!.id)
      first.binding.dispose()

      const second = open(shared, [bc, cd])
      second.binding.back()
      assert.deepEqual(second.links(), ['bc', 'cd', 'ab'])
      second.binding.forward()
      assert.deepEqual(second.links(), ['bc', 'cd'])
    })
  })

  test('should undo a new dependency together with the tasks that it moved', () => {
    assertUndoRedo(() => {
      gantt.batch(() => {
        gantt.addDependency({ predecessorId: 'c1', successorId: 'm', lag: 10 })
        assert.deepEqual(scheduleTasks(gantt, taskStore, ['m']), ['m'])
      })
    })
  })

  test('should undo a drag together with the tasks that it moved', () => {
    gantt.addDependency({ predecessorId: 'c1', successorId: 'c2' })
    gantt.updateTask('c2', { progress: 0 })
    history.dispose()
    history = bindHistory(gantt)

    assertUndoRedo(() => {
      gantt.updateTask('c1', { endDate: new Date('2024-01-04') })
      gantt.updateTask('c1', { endDate: new Date('2024-01-05') })
      assert.deepEqual(scheduleTasks(gantt, taskStore, ['c1']), ['c2'])
    })
  })
})
