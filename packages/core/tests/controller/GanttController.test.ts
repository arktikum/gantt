import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'vitest'

import type { IGanttEventMap, TaskId } from '@/types'

import { GanttController } from '@/controller'
import { TaskStore } from '@/core'
import { DependencyId } from '@/types'

describe('GanttController', () => {
  let gantt: GanttController

  const visibleTask = (id: TaskId) => gantt.visibleTasks.find((task) => task.id === id)

  beforeEach(() => {
    gantt = new GanttController({
      timeline: {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        unit: 'day',
        pixelsPerUnit: 40,
      },
      virtualization: {
        rowHeight: 36,
        overscan: 5,
      },
    })
  })

  describe('task operations', () => {
    test('should add a task', () => {
      const task = gantt.addTask({
        name: 'Test Task',
        startDate: new Date('2024-01-10'),
        endDate: new Date('2024-01-20'),
      })

      assert.ok(task.id)
      assert.equal(task.name, 'Test Task')
      assert.equal(gantt.taskCount, 1)
    })

    test('should add multiple tasks', () => {
      const tasks = gantt.addTasks([
        { name: 'Task 1', startDate: new Date('2024-01-01'), endDate: new Date('2024-01-05') },
        { name: 'Task 2', startDate: new Date('2024-01-06'), endDate: new Date('2024-01-10') },
      ])

      assert.equal(tasks.length, 2)
      assert.equal(gantt.taskCount, 2)
    })

    test('should update a task', () => {
      gantt.addTask({ id: 't1', name: 'Original', startDate: new Date(), endDate: new Date() })

      const updated = gantt.updateTask('t1', { name: 'Updated' })

      assert.ok(updated)
      assert.equal(updated.name, 'Updated')
    })

    test('should remove a task', () => {
      gantt.addTask({ id: 't1', name: 'Task', startDate: new Date(), endDate: new Date() })

      const removed = gantt.removeTask('t1')

      assert.equal(removed, true)
      assert.equal(gantt.taskCount, 0)
    })

    test('should get computed task', () => {
      gantt.addTask({
        id: 't1',
        name: 'Task',
        startDate: new Date('2024-01-10'),
        endDate: new Date('2024-01-20'),
      })

      const computed = visibleTask('t1')

      assert.ok(computed)
      assert.equal(computed.task.name, 'Task')
    })

    test('should move a task within its siblings', () => {
      gantt.addTasks([
        { id: 'a', name: 'A', startDate: new Date(), endDate: new Date() },
        { id: 'b', name: 'B', startDate: new Date(), endDate: new Date() },
        { id: 'c', name: 'C', startDate: new Date(), endDate: new Date() },
      ])

      assert.equal(gantt.moveTask('a', null, 'b'), true)
      assert.deepEqual(
        gantt.visibleTasks.map((task) => task.id),
        ['b', 'a', 'c']
      )
    })

    test('should move a task to the start of its siblings', () => {
      gantt.addTasks([
        { id: 'a', name: 'A', startDate: new Date(), endDate: new Date() },
        { id: 'b', name: 'B', startDate: new Date(), endDate: new Date() },
        { id: 'c', name: 'C', startDate: new Date(), endDate: new Date() },
      ])

      assert.equal(gantt.moveTask('c', null, null), true)
      assert.deepEqual(
        gantt.visibleTasks.map((task) => task.id),
        ['c', 'a', 'b']
      )
    })

    test('should reparent a task', () => {
      gantt.addTasks([
        { id: 'p', name: 'Parent', type: 'summary' },
        { id: 'a', name: 'A', startDate: new Date(), endDate: new Date() },
        { id: 'b', name: 'B', startDate: new Date(), endDate: new Date() },
      ])

      assert.equal(gantt.moveTask('a', 'p', null), true)
      assert.equal(gantt.visibleTasks.find((task) => task.id === 'a')?.task.parentId, 'p')
      assert.deepEqual(
        gantt.visibleTasks.map((task) => task.id),
        ['p', 'a', 'b']
      )
    })

    test('should reject moving a task into its own subtree', () => {
      gantt.addTasks([
        { id: 'p', name: 'Parent', type: 'summary' },
        { id: 'a', name: 'A', startDate: new Date(), endDate: new Date(), parentId: 'p' },
      ])

      assert.equal(gantt.moveTask('p', 'a', null), false)
    })
  })

  describe('dependency operations', () => {
    test('should add a dependency', () => {
      gantt.addTask({ id: 'a', name: 'A', startDate: new Date(), endDate: new Date() })
      gantt.addTask({ id: 'b', name: 'B', startDate: new Date(), endDate: new Date() })

      const dep = gantt.addDependency({ predecessorId: 'a', successorId: 'b' })

      assert.ok(dep.id)
      assert.equal(dep.predecessorId, 'a')
      assert.equal(dep.successorId, 'b')
      assert.equal(gantt.dependencyCount, 1)
    })

    test('should remove dependency when task is removed', () => {
      gantt.addTask({ id: 'a', name: 'A', startDate: new Date(), endDate: new Date() })
      gantt.addTask({ id: 'b', name: 'B', startDate: new Date(), endDate: new Date() })
      gantt.addDependency({ predecessorId: 'a', successorId: 'b' })

      gantt.removeTask('a')

      assert.equal(gantt.dependencyCount, 0)
    })

    test('should get task dependencies', () => {
      gantt.addTask({ id: 'a', name: 'A', startDate: new Date(), endDate: new Date() })
      gantt.addTask({ id: 'b', name: 'B', startDate: new Date(), endDate: new Date() })
      gantt.addTask({ id: 'c', name: 'C', startDate: new Date(), endDate: new Date() })
      gantt.addDependency({ predecessorId: 'a', successorId: 'b' })
      gantt.addDependency({ predecessorId: 'b', successorId: 'c' })

      const predecessors = gantt.visibleDependencies.filter((dep) => dep.successorId === 'b')
      const successors = gantt.visibleDependencies.filter((dep) => dep.predecessorId === 'b')

      assert.equal(predecessors.length, 1)
      assert.equal(successors.length, 1)
    })

    test('should compute dependency paths for rendering', () => {
      // Add tasks with specific dates for predictable pixel positions
      gantt.addTask({
        id: 'a',
        name: 'Task A',
        startDate: new Date('2024-01-10'),
        endDate: new Date('2024-01-20'),
      })
      gantt.addTask({
        id: 'b',
        name: 'Task B',
        startDate: new Date('2024-01-25'),
        endDate: new Date('2024-02-05'),
      })
      gantt.addDependency({ predecessorId: 'a', successorId: 'b', type: 'FS' })

      // Set viewport to make tasks visible
      gantt.setViewport({ x: 0, y: 0, width: 2000, height: 600 })

      const paths = gantt.visibleDependencies

      assert.equal(paths.length, 1)
      assert.equal(paths[0]?.predecessorId, 'a')
      assert.equal(paths[0]?.successorId, 'b')
      assert.equal(paths[0]?.type, 'FS')
      assert.ok(paths[0]?.points.length > 0, 'Path should have points')

      // Verify points have valid coordinates
      for (const point of paths[0]?.points ?? []) {
        assert.ok(typeof point.x === 'number' && !isNaN(point.x), 'x should be a valid number')
        assert.ok(typeof point.y === 'number' && !isNaN(point.y), 'y should be a valid number')
      }
    })

    test('should leave arrowhead clearance when predecessor ends right of successor (FS overlap)', () => {
      // 'a' finishes (2024-01-10) to the right of where 'b' starts (2024-01-05),
      // so the path must route around to enter 'b' from the left.
      gantt.addTask({ id: 'a', name: 'A', startDate: new Date('2024-01-01'), endDate: new Date('2024-01-10') })
      gantt.addTask({ id: 'b', name: 'B', startDate: new Date('2024-01-05'), endDate: new Date('2024-01-08') })
      gantt.addDependency({ predecessorId: 'a', successorId: 'b', type: 'FS' })

      gantt.setViewport({ x: 0, y: 0, width: 2000, height: 600 })

      const path = gantt.visibleDependencies[0]
      assert.ok(path)

      const points = path.points
      const last = points[points.length - 1]!
      const corner = points[points.length - 2]!

      // The final run into the successor must be horizontal and long enough
      // that the arrowhead does not overlap the corner where the line turns.
      assert.equal(last.y, corner.y, 'final approach should be horizontal')
      assert.ok(last.x - corner.x >= 14, `final approach should clear the arrowhead, got ${last.x - corner.x}px`)
    })

    test('should drop dependencies whose endpoint is collapsed away', () => {
      gantt.addTask({ id: 'summary', name: 'Summary', type: 'summary' })
      gantt.addTask({ id: 'child', name: 'Child', parentId: 'summary' })
      gantt.addTask({ id: 'other', name: 'Other' })
      gantt.addDependency({ predecessorId: 'child', successorId: 'other' })

      gantt.setCollapsed('summary', true)

      assert.equal(gantt.visibleDependencies.length, 0)
    })

    test('should remove dependencies of cascaded children', () => {
      gantt.addTask({ id: 'summary', name: 'Summary', type: 'summary' })
      gantt.addTask({ id: 'child', name: 'Child', parentId: 'summary' })
      gantt.addTask({ id: 'other', name: 'Other' })
      gantt.addDependency({ predecessorId: 'child', successorId: 'other' })

      gantt.removeTask('summary')

      assert.equal(gantt.dependencyCount, 0)
    })
  })

  describe('hierarchy operations', () => {
    test('should toggle collapse', () => {
      gantt.addTask({ id: 'parent', name: 'Parent', type: 'summary' })
      gantt.addTask({ id: 'child', name: 'Child', parentId: 'parent', startDate: new Date(), endDate: new Date() })

      assert.equal(visibleTask('parent')?.isCollapsed, false)

      gantt.toggleCollapse('parent')
      assert.equal(visibleTask('parent')?.isCollapsed, true)

      gantt.toggleCollapse('parent')
      assert.equal(visibleTask('parent')?.isCollapsed, false)
    })

    test('should expand all', () => {
      gantt.addTask({ id: 'p1', name: 'Parent 1', type: 'summary' })
      gantt.addTask({ id: 'p2', name: 'Parent 2', type: 'summary' })
      gantt.toggleCollapse('p1')
      gantt.toggleCollapse('p2')

      gantt.expandAll()

      assert.equal(visibleTask('p1')?.isCollapsed, false)
      assert.equal(visibleTask('p2')?.isCollapsed, false)
    })

    test('should collapse all summaries', () => {
      gantt.addTask({ id: 'p1', name: 'Parent 1', type: 'summary' })
      gantt.addTask({ id: 'p2', name: 'Parent 2', type: 'summary' })
      gantt.addTask({ id: 'task', name: 'Task', startDate: new Date(), endDate: new Date() })

      gantt.collapseAll()

      assert.equal(visibleTask('p1')?.isCollapsed, true)
      assert.equal(visibleTask('p2')?.isCollapsed, true)
    })

    test('should hide children when parent is collapsed', () => {
      gantt.addTask({ id: 'parent', name: 'Parent', type: 'summary' })
      gantt.addTask({ id: 'child', name: 'Child', parentId: 'parent', startDate: new Date(), endDate: new Date() })

      assert.ok(visibleTask('child'))

      gantt.toggleCollapse('parent')

      assert.equal(visibleTask('child'), undefined)
    })
  })

  describe('viewport operations', () => {
    test('should set viewport', () => {
      gantt.setViewport({ x: 100, y: 50, width: 1200, height: 800 })

      assert.equal(gantt.viewport.x, 100)
      assert.equal(gantt.viewport.y, 50)
      assert.equal(gantt.viewport.width, 1200)
      assert.equal(gantt.viewport.height, 800)
    })

    test('should keep visible tasks while scrolling within the same rows', () => {
      gantt.addTask({ id: 'a', name: 'A', startDate: new Date('2024-01-01'), endDate: new Date('2024-01-05') })
      const before = gantt.visibleTasks

      gantt.setViewport({ x: 100 })

      assert.equal(gantt.visibleTasks, before)
    })

    test('should update visible tasks when other rows become visible', () => {
      gantt.addTasks(
        Array.from({ length: 100 }, (_, i) => ({
          id: `t${i}`,
          name: `Task ${i}`,
          startDate: new Date('2024-01-01'),
          endDate: new Date('2024-01-05'),
        }))
      )

      gantt.setViewport({ y: 50 * 36 })

      assert.ok(visibleTask('t50'))
      assert.equal(visibleTask('t0'), undefined)
    })

    test('should compute visible tasks of a prefilled store', () => {
      const taskStore = new TaskStore()
      taskStore.add({ id: 'a', name: 'A', startDate: new Date('2024-01-01'), endDate: new Date('2024-01-05') })
      gantt = new GanttController({ taskStore })

      gantt.setViewport({ width: 1000 })

      assert.ok(visibleTask('a'))
    })

    test('should scroll to task', () => {
      gantt.addTask({
        id: 't1',
        name: 'Task',
        startDate: new Date('2024-06-15'),
        endDate: new Date('2024-06-20'),
      })

      const scrolled = gantt.scrollToTask('t1')

      assert.equal(scrolled, true)
      // Viewport should have moved to include the task
    })

    test('should scroll to a task vertically only when its row is hidden', () => {
      const dates = { startDate: new Date('2024-06-15'), endDate: new Date('2024-06-20') }
      gantt.addTasks(Array.from({ length: 30 }, (_, i) => ({ id: `t${i}`, name: `Task ${i}`, ...dates })))
      gantt.setViewport({ x: 0, y: 0, width: 800, height: 360 })

      gantt.scrollToTaskVertically('t5')
      assert.equal(gantt.viewport.y, 0)

      gantt.scrollToTaskVertically('t20')
      assert.equal(gantt.viewport.y, 21 * 36 - 360)
      assert.equal(gantt.viewport.x, 0)
    })

    test('should scroll to today', () => {
      gantt.scrollToToday()
      // Viewport x should change (unless today is already visible)
    })
  })

  describe('layout operations', () => {
    test('should get virtualized layout', () => {
      gantt.addTasks([
        { id: 't1', name: 'Task 1', startDate: new Date('2024-01-01'), endDate: new Date('2024-01-05') },
        { id: 't2', name: 'Task 2', startDate: new Date('2024-01-06'), endDate: new Date('2024-01-10') },
      ])
      gantt.setViewport({ x: 0, y: 0, width: 800, height: 400 })

      const layout = gantt.getLayout()

      assert.ok(layout.visibleRows.length > 0)
      assert.ok(layout.visibleColumns.length > 0)
      assert.ok(layout.totalHeight > 0)
      assert.ok(layout.totalWidth > 0)
    })

    test('should get task layouts', () => {
      gantt.addTasks([{ id: 't1', name: 'Task 1', startDate: new Date('2024-01-01'), endDate: new Date('2024-01-10') }])
      gantt.setViewport({ x: 0, y: 0, width: 800, height: 400 })

      const taskLayouts = gantt.visibleTasks

      assert.ok(taskLayouts.length > 0)
      const layout = taskLayouts[0]!
      assert.equal(layout.id, 't1')
      assert.ok(layout.layout.bar.width > 0)
    })
  })

  test('should update the critical path of a linked summary when its subtask is moved out', () => {
    gantt = new GanttController({ criticalPath: { enabled: true, slackThreshold: 0 } })
    gantt.addTasks([
      { id: 'p', name: 'P', type: 'summary' },
      { id: 'p1', name: 'P1', parentId: 'p', startDate: '2024-01-01', endDate: '2024-01-03' },
      { id: 'p2', name: 'P2', parentId: 'p', startDate: '2024-01-03', endDate: '2024-01-10' },
      { id: 'next', name: 'Next', startDate: '2024-01-03', endDate: '2024-01-05' },
    ])
    gantt.addDependency({ predecessorId: 'p', successorId: 'next' })
    assert.equal(visibleTask('next')?.isDelayed, true)

    gantt.moveTask('p2', null, 'p')

    assert.equal(visibleTask('next')?.isDelayed, false)
  })

  test('should support a task with id 0', () => {
    gantt.addTasks([
      { id: 0, name: 'Group', type: 'summary' },
      { id: 'other', name: 'Other' },
    ])

    gantt.addTask({ id: 'child', name: 'Child', parentId: 0 })

    assert.deepEqual(
      [0, 1, 2].map((row) => gantt.getTaskAtRow(row)?.id),
      [0, 'child', 'other']
    )
  })

  test('should filter tasks only once and deselect hidden ones', () => {
    gantt.addTasks([
      { id: 'done', name: 'Done', finished: true },
      { id: 'open', name: 'Open' },
    ])
    gantt.selectTask('done')

    gantt.setFilter((task) => task.type === 'task' && !task.finished)
    gantt.updateTask('open', { finished: true })

    assert.deepEqual(
      gantt.visibleTasks.map(({ id }) => id),
      ['open']
    )
    assert.equal(gantt.getSelectedTaskIds().size, 0)
  })

  describe('dependencies between nested tasks', () => {
    beforeEach(() => {
      gantt.addTasks([
        { id: 'project', name: 'Project', type: 'summary' },
        { id: 'phase', name: 'Phase', type: 'summary', parentId: 'project' },
        { id: 'child', name: 'Child', parentId: 'phase' },
        { id: 'other', name: 'Other', type: 'summary' },
        { id: 'outside', name: 'Outside', parentId: 'other' },
      ])
    })

    test('should reject a dependency between a summary and its descendant', () => {
      assert.throws(() => gantt.addDependency({ predecessorId: 'phase', successorId: 'child' }))
      assert.throws(() => gantt.addDependency({ predecessorId: 'child', successorId: 'project' }))
      assert.equal(gantt.dependencyCount, 0)
    })

    test('should allow a dependency between a summary and an unrelated task', () => {
      gantt.addDependency({ predecessorId: 'phase', successorId: 'outside' })
      assert.equal(gantt.dependencyCount, 1)
    })

    test('should not move a subtree under a summary it depends on', () => {
      gantt.addDependency({ predecessorId: 'project', successorId: 'outside' })

      assert.equal(gantt.moveTask('outside', 'phase', null), false)
      assert.equal(gantt.moveTask('other', 'phase', null), false)
      assert.equal(gantt.moveTask('outside', null, null), true)
    })
  })

  describe('critical path', () => {
    test('should calculate critical path', () => {
      // Contiguous FS chain (each task starts when the previous finishes) so the
      // chain has zero slack and forms a real critical path.
      gantt.addTasks([
        { id: 'a', name: 'A', startDate: new Date('2024-01-01'), endDate: new Date('2024-01-05') },
        { id: 'b', name: 'B', startDate: new Date('2024-01-05'), endDate: new Date('2024-01-10') },
        { id: 'c', name: 'C', startDate: new Date('2024-01-10'), endDate: new Date('2024-01-15') },
      ])
      gantt.addDependency({ predecessorId: 'a', successorId: 'b' })
      gantt.addDependency({ predecessorId: 'b', successorId: 'c' })

      assert.deepEqual(
        gantt.visibleTasks.map((task) => task.isCritical),
        [true, true, true]
      )
    })

    test('should return null for circular dependencies', () => {
      // Note: addDependency prevents cycles, so this tests the safeguard
      gantt.addTasks([
        { id: 'a', name: 'A', startDate: new Date(), endDate: new Date() },
        { id: 'b', name: 'B', startDate: new Date(), endDate: new Date() },
      ])
      gantt.addDependency({ predecessorId: 'a', successorId: 'b' })

      // This should throw when trying to add
      assert.throws(() => {
        gantt.addDependency({ predecessorId: 'b', successorId: 'a' })
      })
    })

    test('should refresh a summary after its child moves', () => {
      gantt.addTask({ id: 'summary', name: 'Summary', type: 'summary' })
      gantt.addTask({
        id: 'child',
        name: 'Child',
        parentId: 'summary',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-03'),
      })
      gantt.addTask({ id: 'next', name: 'Next', startDate: new Date('2024-01-10'), endDate: new Date('2024-01-11') })
      gantt.addDependency({ predecessorId: 'summary', successorId: 'next' })
      assert.equal(visibleTask('summary')?.isCritical, false)

      // Ending exactly where 'next' starts leaves the summary with zero slack
      gantt.updateTask('child', { startDate: new Date('2024-01-07'), endDate: new Date('2024-01-10') })

      assert.equal(visibleTask('summary')?.isCritical, true)
    })

    test('should toggle critical path at runtime', () => {
      gantt.addTasks([
        { id: 'a', name: 'A', startDate: new Date('2024-01-01'), duration: 5 },
        { id: 'b', name: 'B', startDate: new Date('2024-01-06'), duration: 5 },
      ])
      gantt.addDependency({ predecessorId: 'a', successorId: 'b' })
      const criticalFlags = () => [
        ...gantt.visibleTasks.map((it) => it.isCritical),
        ...gantt.visibleDependencies.map((it) => it.isCritical),
      ]
      assert.deepEqual(criticalFlags(), [true, true, true])

      gantt.setCriticalPathEnabled(false)
      assert.deepEqual(criticalFlags(), [false, false, false])

      gantt.setCriticalPathEnabled(true)
      assert.deepEqual(criticalFlags(), [true, true, true])
    })

    test('should switch between the critical path of the project and of each chain', () => {
      gantt.addTasks([
        { id: 'a', name: 'A', startDate: '2024-01-01', endDate: '2024-01-03' },
        { id: 'b', name: 'B', startDate: '2024-01-03', endDate: '2024-01-05' },
        { id: 'last', name: 'Last', startDate: '2024-01-08', endDate: '2024-01-12' },
      ])
      gantt.addDependency({ predecessorId: 'a', successorId: 'b' })
      const criticalIds = () => gantt.visibleTasks.filter((it) => it.isCritical).map(({ id }) => id)
      assert.deepEqual(criticalIds(), ['last'])

      gantt.setCriticalPathScope('chain')
      assert.deepEqual(criticalIds(), ['a', 'b'])
    })

    test('should return slack in working days', () => {
      gantt.addTasks([
        { id: 'friday', name: 'Until Friday', startDate: '2024-01-01', endDate: '2024-01-06' },
        { id: 'tuesday', name: 'Until Tuesday', startDate: '2024-01-01', endDate: '2024-01-10' },
      ])

      assert.equal(visibleTask('friday')?.slack, 2)
      assert.equal(visibleTask('tuesday')?.slack, 0)
    })

    test('should refresh critical path when another task becomes the last one', () => {
      gantt.addTasks([
        { id: 'a', name: 'A', startDate: '2024-01-01', endDate: '2024-01-05' },
        { id: 'b', name: 'B', startDate: '2024-01-01', endDate: '2024-01-04' },
      ])
      assert.equal(visibleTask('a')?.isCritical, true)

      gantt.updateTask('b', { endDate: '2024-01-09' })

      assert.equal(visibleTask('a')?.isCritical, false)
      assert.equal(visibleTask('b')?.isCritical, true)
    })

    test('should refresh the tasks before a changed one', () => {
      gantt.addTasks([
        { id: 'a', name: 'A', startDate: '2024-01-01', endDate: '2024-01-03' },
        { id: 'b', name: 'B', startDate: '2024-01-03', endDate: '2024-01-05' },
        { id: 'last', name: 'Last', startDate: '2024-01-01', endDate: '2024-01-10' },
      ])
      gantt.addDependency({ predecessorId: 'a', successorId: 'b' })
      assert.equal(visibleTask('a')?.isCritical, false)

      gantt.updateTask('b', { endDate: '2024-01-10' })

      assert.equal(visibleTask('a')?.isCritical, true)
    })

    test('should refresh critical path when holidays change', () => {
      gantt.addTasks([
        { id: 'a', name: 'A', startDate: new Date('2024-01-01'), endDate: new Date('2024-01-03') },
        { id: 'b', name: 'B', startDate: new Date('2024-01-04'), endDate: new Date('2024-01-05') },
      ])
      gantt.addDependency({ predecessorId: 'a', successorId: 'b' })
      assert.equal(visibleTask('a')?.isCritical, false)

      gantt.setTimelineConfig({ holidays: [new Date('2024-01-03')] })

      assert.equal(visibleTask('a')?.isCritical, true)
    })

    test('should refresh critical path when group root id is 0', () => {
      gantt.addTask({ id: 0, name: 'A', startDate: new Date('2024-01-01'), endDate: new Date('2024-01-05') })
      gantt.addTask({ id: 1, name: 'B', startDate: new Date('2024-01-05'), endDate: new Date('2024-01-09') })
      gantt.addTask({ id: 2, name: 'C', startDate: new Date('2024-01-05'), endDate: new Date('2024-01-12') })
      gantt.addDependency({ predecessorId: 0, successorId: 1 })
      gantt.addDependency({ predecessorId: 0, successorId: 2 })

      assert.equal(visibleTask(0)?.isCritical, true)
      assert.equal(visibleTask(1)?.isCritical, false)
      assert.equal(visibleTask(2)?.isCritical, true)

      // Shorten the longer terminal task so the other branch becomes the longest path.
      gantt.updateTask(2, { startDate: new Date('2024-01-05'), endDate: new Date('2024-01-07') })

      assert.equal(visibleTask(0)?.isCritical, true)
      assert.equal(visibleTask(1)?.isCritical, true)
      assert.equal(visibleTask(2)?.isCritical, false)
    })
  })

  describe('extendTimelineToTasks()', () => {
    const addTask = (startDate: string, endDate: string) =>
      gantt.addTask({ id: 't1', name: 'Task', startDate: new Date(startDate), endDate: new Date(endDate) })

    test('should extend the end', () => {
      addTask('2024-12-30', '2025-01-10')
      gantt.extendTimelineToTasks(['t1'])
      assert.deepEqual(gantt.getTimelineConfig().endDate, new Date('2025-01-11'))
      assert.equal(gantt.viewport.x, 0)
    })

    test('should extend the start and keep the same dates in view', () => {
      gantt.setViewport({ x: 100 })
      addTask('2023-12-29', '2024-01-05')
      gantt.extendTimelineToTasks(['t1'])
      assert.deepEqual(gantt.getTimelineConfig().startDate, new Date('2023-12-28'))
      assert.equal(gantt.viewport.x, 100 + 4 * 40)
    })

    test('should extend the start within the same calendar unit', () => {
      gantt.setTimelineConfig({ startDate: new Date('2024-05-15'), unit: 'month' })
      addTask('2024-05-10', '2024-06-10')
      gantt.extendTimelineToTasks(['t1'])
      assert.ok(gantt.getTimelineConfig().startDate <= new Date('2024-05-10'))
    })

    test('should keep the same months in view', () => {
      gantt.setTimelineConfig({ startDate: new Date('2024-03-31'), unit: 'month' })
      gantt.setViewport({ x: 100 })
      addTask('2024-03-01', '2024-04-05')
      gantt.extendTimelineToTasks(['t1'])
      assert.deepEqual(gantt.getTimelineConfig().startDate, new Date('2024-02-01'))
      assert.equal(gantt.viewport.x, 100 + 40)
    })

    test('should keep the range when the task fits', () => {
      const config = gantt.getTimelineConfig()
      addTask('2024-01-01', '2024-12-31')
      gantt.extendTimelineToTasks(['t1'])
      assert.equal(gantt.getTimelineConfig(), config)
    })
  })

  describe('timeline operations', () => {
    test('should set zoom', () => {
      gantt.setZoom(60)
      assert.equal(gantt.getTimelineConfig().pixelsPerUnit, 60)
    })

    test('should set time scale unit', () => {
      gantt.setTimeScaleUnit('week')
      assert.equal(gantt.getTimelineConfig().unit, 'week')
    })
  })

  describe('selection', () => {
    test('should select task', () => {
      gantt.addTask({ id: 't1', name: 'Task', startDate: new Date(), endDate: new Date() })

      gantt.selectTask('t1')

      assert.equal(gantt.getSelectedTaskIds().has('t1'), true)
      assert.deepEqual(gantt.getSelectedTaskIds(), new Set(['t1']))
    })

    test('should support multi-select', () => {
      gantt.addTask({ id: 't1', name: 'Task 1', startDate: new Date(), endDate: new Date() })
      gantt.addTask({ id: 't2', name: 'Task 2', startDate: new Date(), endDate: new Date() })

      gantt.selectTask('t1')
      gantt.selectTask('t2', true)

      assert.equal(gantt.getSelectedTaskIds().size, 2)
    })

    test('should select a contiguous range from the anchor', () => {
      gantt.addTasks([
        { id: 't1', name: 'Task 1', startDate: new Date(), endDate: new Date() },
        { id: 't2', name: 'Task 2', startDate: new Date(), endDate: new Date() },
        { id: 't3', name: 'Task 3', startDate: new Date(), endDate: new Date() },
        { id: 't4', name: 'Task 4', startDate: new Date(), endDate: new Date() },
      ])

      gantt.selectTask('t1')
      gantt.selectTaskRange('t3')

      assert.deepEqual(gantt.getSelectedTaskIds(), new Set(['t1', 't2', 't3']))
    })

    test('should select a range regardless of direction', () => {
      gantt.addTasks([
        { id: 't1', name: 'Task 1', startDate: new Date(), endDate: new Date() },
        { id: 't2', name: 'Task 2', startDate: new Date(), endDate: new Date() },
        { id: 't3', name: 'Task 3', startDate: new Date(), endDate: new Date() },
        { id: 't4', name: 'Task 4', startDate: new Date(), endDate: new Date() },
      ])

      gantt.selectTask('t3')
      gantt.selectTaskRange('t1')

      assert.deepEqual(gantt.getSelectedTaskIds(), new Set(['t1', 't2', 't3']))
    })

    test('should fall back to single selection without an anchor', () => {
      gantt.addTasks([
        { id: 't1', name: 'Task 1', startDate: new Date(), endDate: new Date() },
        { id: 't2', name: 'Task 2', startDate: new Date(), endDate: new Date() },
      ])

      gantt.selectTaskRange('t2')

      assert.deepEqual(gantt.getSelectedTaskIds(), new Set(['t2']))
    })

    test('should clear selection on single select', () => {
      gantt.addTask({ id: 't1', name: 'Task 1', startDate: new Date(), endDate: new Date() })
      gantt.addTask({ id: 't2', name: 'Task 2', startDate: new Date(), endDate: new Date() })

      gantt.selectTask('t1')
      gantt.selectTask('t2')

      assert.equal(gantt.getSelectedTaskIds().size, 1)
      assert.equal(gantt.getSelectedTaskIds().has('t2'), true)
    })

    test('should clear all selection', () => {
      gantt.addTask({ id: 't1', name: 'Task 1', startDate: new Date(), endDate: new Date() })
      gantt.selectTask('t1')

      gantt.clearSelection()

      assert.equal(gantt.getSelectedTaskIds().size, 0)
    })
  })

  describe('events', () => {
    test('should emit tasks:added event', () => {
      let emitted = false
      gantt.on('tasks:added', () => {
        emitted = true
      })

      gantt.addTask({ name: 'Task', startDate: new Date(), endDate: new Date() })

      assert.equal(emitted, true)
    })

    test('should emit tasks:updated event', () => {
      let emitted = false
      gantt.addTask({ id: 't1', name: 'Task', startDate: new Date(), endDate: new Date() })
      gantt.on('tasks:updated', () => {
        emitted = true
      })

      gantt.updateTask('t1', { name: 'Updated' })

      assert.equal(emitted, true)
    })

    test('should emit tasks:removed event', () => {
      let emitted = false
      gantt.addTask({ id: 't1', name: 'Task', startDate: new Date(), endDate: new Date() })
      gantt.on('tasks:removed', () => {
        emitted = true
      })

      gantt.removeTask('t1')

      assert.equal(emitted, true)
    })

    test('should report previous and current task on update', () => {
      const previous = gantt.addTask({ id: 't1', name: 'Task', startDate: '2024-01-01', endDate: '2024-01-03' })
      const payloads: IGanttEventMap['tasks:updated'][] = []
      gantt.on('tasks:updated', (payload) => payloads.push(payload))

      const current = gantt.updateTask('t1', { startDate: '2024-01-05', endDate: '2024-01-07' })

      assert.deepEqual(payloads, [{ changes: [{ previous, current }] }])
      assert.deepEqual(gantt.updateTask('t1', { startDate: '2024-01-01', endDate: '2024-01-03' }), previous)
    })

    test('should report positions on move', () => {
      gantt.addTasks([
        { id: 'p', name: 'P', type: 'summary' },
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ])
      const payloads: IGanttEventMap['tasks:moved'][] = []
      gantt.on('tasks:moved', (payload) => payloads.push(payload))

      gantt.moveTask('a', 'p', null)

      assert.deepEqual(payloads, [
        { taskId: 'a', from: { parentId: null, afterId: 'p' }, to: { parentId: 'p', afterId: null } },
      ])
    })

    test('should report removed tasks in tree order with their dependencies', () => {
      gantt.addTasks([
        { id: 'p', name: 'P', type: 'summary' },
        { id: 'c1', name: 'C1', parentId: 'p' },
        { id: 'c2', name: 'C2', parentId: 'p' },
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ])
      const dependency = gantt.addDependency({ predecessorId: 'c1', successorId: 'a' })
      const payloads: IGanttEventMap['tasks:removed'][] = []
      gantt.on('tasks:removed', (payload) => payloads.push(payload))

      gantt.removeTasks(['a', 'c1', 'p'])

      assert.equal(payloads.length, 1)
      assert.deepEqual(
        payloads[0]!.tasks.map(({ task, afterId }) => [task.id, task.parentId, afterId]),
        [
          ['p', null, null],
          ['c1', 'p', null],
          ['c2', 'p', 'c1'],
          ['a', null, 'p'],
        ]
      )
      assert.deepEqual(payloads[0]!.dependencies, [dependency])
    })

    test('should report removed dependency', () => {
      gantt.addTasks([
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ])
      const dependency = gantt.addDependency({ predecessorId: 'a', successorId: 'b' })
      const payloads: IGanttEventMap['dependencies:removed'][] = []
      gantt.on('dependencies:removed', (payload) => payloads.push(payload))

      gantt.removeDependency(dependency.id)

      assert.deepEqual(payloads, [{ dependencyIds: [dependency.id], dependencies: [dependency] }])
    })

    test('should report only dependencies that were actually removed', () => {
      gantt.addTasks([
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ])
      const dependency = gantt.addDependency({ predecessorId: 'a', successorId: 'b' })
      const payloads: IGanttEventMap['dependencies:removed'][] = []
      gantt.on('dependencies:removed', (payload) => payloads.push(payload))

      assert.equal(gantt.removeDependencies([dependency.id, DependencyId('unknown')]), true)
      assert.equal(gantt.removeDependencies([dependency.id]), false)
      assert.equal(gantt.removeDependencies([]), false)

      assert.deepEqual(payloads, [{ dependencyIds: [dependency.id], dependencies: [dependency] }])
    })

    test('should unsubscribe from events', () => {
      let count = 0
      const unsubscribe = gantt.on('tasks:added', () => {
        count++
      })

      gantt.addTask({ name: 'Task 1', startDate: new Date(), endDate: new Date() })
      unsubscribe()
      gantt.addTask({ name: 'Task 2', startDate: new Date(), endDate: new Date() })

      assert.equal(count, 1)
    })
  })

  describe('clear()', () => {
    test('should clear all data', () => {
      gantt.addTask({ id: 't1', name: 'Task', startDate: new Date(), endDate: new Date() })
      gantt.addTask({ id: 't2', name: 'Task 2', startDate: new Date(), endDate: new Date() })
      gantt.addDependency({ predecessorId: 't1', successorId: 't2' })
      gantt.selectTask('t1')

      gantt.clear()

      assert.equal(gantt.taskCount, 0)
      assert.equal(gantt.dependencyCount, 0)
      assert.equal(gantt.getSelectedTaskIds().size, 0)
      assert.equal(gantt.visibleTasks.length, 0)
      assert.equal(gantt.visibleDependencies.length, 0)
    })
  })

  test('consistient groupEnd: B→C not critical with/without D', () => {
    gantt.addTask({ id: 'a', name: 'A', startDate: new Date('2024-01-01'), endDate: new Date('2024-01-05') })
    gantt.addTask({ id: 'b', name: 'B', startDate: new Date('2024-01-05'), endDate: new Date('2024-01-10') })
    gantt.addTask({ id: 'c', name: 'C', startDate: new Date('2024-01-10'), endDate: new Date('2024-01-15') })
    gantt.addTask({ id: 'd', name: 'D', startDate: new Date('2024-01-10'), endDate: new Date('2024-01-12') })
    gantt.addTask({ id: 'e', name: 'E', startDate: new Date('2024-01-12'), endDate: new Date('2024-01-25') })
    gantt.addDependency({ predecessorId: 'a', successorId: 'b', type: 'FS' })
    gantt.addDependency({ predecessorId: 'b', successorId: 'c', type: 'FS' })
    gantt.addDependency({ predecessorId: 'b', successorId: 'd', type: 'FS' })
    gantt.addDependency({ predecessorId: 'd', successorId: 'e', type: 'FS' })

    gantt.setViewport({ x: 0, y: 0, width: 800, height: 400 })

    const withC = gantt.visibleDependencies
    const bcPath = withC.find((p) => p.predecessorId === 'b' && p.successorId === 'c')
    assert.ok(bcPath)
    assert.equal(bcPath.isCritical, false, 'B→C should be NOT critical without D')

    gantt.updateTask('a', { name: 'A updated' })

    const withD = gantt.visibleDependencies
    const bcFinal = withD.find((p) => p.predecessorId === 'b' && p.successorId === 'c')
    assert.ok(bcFinal)
    assert.equal(bcFinal.isCritical, false, 'B→C should NOT be critical with D')
  })
})
