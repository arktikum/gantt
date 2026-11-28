import { allTaskIds } from '@tests/helpers/taskStore.ts'
import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import type { ICriticalPathResult } from '@/index.ts'

import { createGantt, CriticalPathAnalyzer, DependencyGraph, TaskStore } from '@/index.ts'

function computeCriticalPath(taskStore: TaskStore, dependencyGraph: DependencyGraph): ICriticalPathResult {
  const analyzer = new CriticalPathAnalyzer({ enabled: true, slackThreshold: 0 })
  return analyzer.analyze(taskStore.getTimings(), dependencyGraph, allTaskIds(taskStore))
}

describe('Integration: Full Workflow', () => {
  test('should handle a complete project scenario', () => {
    const gantt = createGantt({
      timeline: {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-06-30'),
        unit: 'day',
        pixelsPerUnit: 40,
        workingDays: [1, 2, 3, 4, 5],
      },
      virtualization: {
        rowHeight: 36,
        overscan: 5,
      },
      criticalPath: {
        enabled: true,
        slackThreshold: 0,
      },
    })

    // Add project structure
    gantt.addTask({ id: 'project', name: 'Project Alpha', type: 'summary' })

    // Phase 1: Design
    gantt.addTask({ id: 'phase1', name: 'Design Phase', type: 'summary', parentId: 'project' })
    gantt.addTask({
      id: 'requirements',
      name: 'Gather Requirements',
      parentId: 'phase1',
      startDate: new Date('2024-01-08'),
      endDate: new Date('2024-01-19'),
      progress: 100,
    })
    gantt.addTask({
      id: 'design',
      name: 'Create Design',
      parentId: 'phase1',
      startDate: new Date('2024-01-22'),
      endDate: new Date('2024-02-02'),
      progress: 100,
    })

    // Phase 2: Development
    gantt.addTask({ id: 'phase2', name: 'Development Phase', type: 'summary', parentId: 'project' })
    gantt.addTask({
      id: 'backend',
      name: 'Backend Development',
      parentId: 'phase2',
      startDate: new Date('2024-02-05'),
      endDate: new Date('2024-03-15'),
      progress: 75,
    })
    gantt.addTask({
      id: 'frontend',
      name: 'Frontend Development',
      parentId: 'phase2',
      startDate: new Date('2024-02-12'),
      endDate: new Date('2024-03-29'),
      progress: 50,
    })

    // Phase 3: Testing
    gantt.addTask({ id: 'phase3', name: 'Testing Phase', type: 'summary', parentId: 'project' })
    gantt.addTask({
      id: 'testing',
      name: 'QA Testing',
      parentId: 'phase3',
      startDate: new Date('2024-04-01'),
      endDate: new Date('2024-04-19'),
      progress: 0,
    })

    // Milestones
    gantt.addTask({
      id: 'milestone-design',
      name: 'Design Complete',
      type: 'milestone',
      parentId: 'phase1',
      startDate: new Date('2024-02-02'),
    })
    gantt.addTask({
      id: 'milestone-release',
      name: 'Release',
      type: 'milestone',
      parentId: 'project',
      startDate: new Date('2024-04-22'),
    })

    // Add dependencies
    gantt.addDependency({ predecessorId: 'requirements', successorId: 'design', type: 'FS' })
    gantt.addDependency({ predecessorId: 'design', successorId: 'milestone-design', type: 'FS' })
    gantt.addDependency({ predecessorId: 'design', successorId: 'backend', type: 'FS' })
    gantt.addDependency({ predecessorId: 'design', successorId: 'frontend', type: 'FS', lag: 5 })
    gantt.addDependency({ predecessorId: 'backend', successorId: 'testing', type: 'FS' })
    gantt.addDependency({ predecessorId: 'frontend', successorId: 'testing', type: 'FS' })
    gantt.addDependency({ predecessorId: 'testing', successorId: 'milestone-release', type: 'FS' })

    // Verify structure
    assert.equal(gantt.taskCount, 11)
    assert.equal(gantt.dependencyCount, 7)

    // Verify hierarchy rollup
    const visibleTask = (id: string) => gantt.visibleTasks.find((task) => task.id === id)

    const projectComputed = visibleTask('project')
    assert.ok(projectComputed)
    assert.equal(projectComputed.task.type, 'summary')
    assert.deepEqual(projectComputed.dates.startDate, new Date('2024-01-08')) // Earliest child

    // Verify hierarchy levels
    assert.equal(visibleTask('requirements')?.level, 2) // project -> phase1 -> requirements

    // Verify critical path
    assert.ok(gantt.visibleTasks.some((task) => task.isCritical))

    // Set viewport and get layout
    gantt.setViewport({ x: 0, y: 0, width: 1200, height: 600 })
    const layout = gantt.getLayout()

    assert.ok(layout.visibleRows.length > 0)
    assert.ok(layout.visibleColumns.length > 0)
    assert.ok(layout.totalHeight > 0)

    // Test collapse behavior
    gantt.toggleCollapse('phase2')
    gantt.getLayout() // Trigger recalculation

    // Children of phase2 should be hidden
    assert.equal(visibleTask('backend'), undefined)

    // Expand again
    gantt.toggleCollapse('phase2')
    assert.ok(visibleTask('backend'))

    // Test task layouts
    const taskLayouts = gantt.visibleTasks
    assert.ok(taskLayouts.length > 0)

    const backendLayout = taskLayouts.find((l) => l.id === 'backend')
    assert.ok(backendLayout)
    assert.ok(backendLayout.layout.bar.width > 0)
    assert.ok(backendLayout.layout.bar.progressWidth > 0) // 75% progress

    // Test scroll to task
    gantt.scrollToTask('testing')
    // Viewport should have moved

    // Test zoom
    gantt.setZoom(60)
    assert.equal(gantt.getTimelineConfig().pixelsPerUnit, 60)

    // Get updated layout
    const zoomedLayout = gantt.getLayout()
    assert.ok(zoomedLayout.totalWidth > layout.totalWidth) // Wider at higher zoom
  })

  test('should handle all dependency types correctly', () => {
    const gantt = createGantt({
      timeline: {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-03-31'),
      },
    })

    // Setup tasks
    gantt.addTask({
      id: 'a',
      name: 'Task A',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-10'),
    })
    gantt.addTask({
      id: 'b-fs',
      name: 'B (FS from A)',
      startDate: new Date('2024-01-11'),
      endDate: new Date('2024-01-20'),
    })
    gantt.addTask({
      id: 'c-ss',
      name: 'C (SS from A)',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-15'),
    })
    gantt.addTask({
      id: 'd-ff',
      name: 'D (FF from A)',
      startDate: new Date('2024-01-05'),
      endDate: new Date('2024-01-10'),
    })
    gantt.addTask({
      id: 'e-sf',
      name: 'E (SF from A)',
      startDate: new Date('2023-12-25'),
      endDate: new Date('2024-01-01'),
    })

    // Add all dependency types
    gantt.addDependency({ predecessorId: 'a', successorId: 'b-fs', type: 'FS' })
    gantt.addDependency({ predecessorId: 'a', successorId: 'c-ss', type: 'SS' })
    gantt.addDependency({ predecessorId: 'a', successorId: 'd-ff', type: 'FF' })
    gantt.addDependency({ predecessorId: 'a', successorId: 'e-sf', type: 'SF' })

    assert.equal(gantt.dependencyCount, 4)

    // Critical path should still work
    assert.ok(gantt.visibleTasks.some((task) => task.isCritical))
  })

  test('should handle large datasets with virtualization', () => {
    const gantt = createGantt({
      timeline: {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2025-12-31'),
        unit: 'day',
        pixelsPerUnit: 20,
      },
      virtualization: {
        rowHeight: 30,
        overscan: 3,
      },
    })

    // Add 1000 tasks
    const tasks = Array.from({ length: 1000 }, (_, i) => ({
      id: `task-${i}`,
      name: `Task ${i}`,
      startDate: new Date(2024, 0, 1 + (i % 365)),
      endDate: new Date(2024, 0, 5 + (i % 365)),
    }))

    const startTime = performance.now()
    gantt.addTasks(tasks)
    const addTime = performance.now() - startTime

    assert.equal(gantt.taskCount, 1000)
    assert.ok(addTime < 1000, `Adding 1000 tasks took ${addTime}ms`)

    // Set viewport
    gantt.setViewport({ x: 0, y: 0, width: 1200, height: 600 })

    // Get layout should only return visible rows
    const layoutStart = performance.now()
    const layout = gantt.getLayout()
    const layoutTime = performance.now() - layoutStart

    assert.ok(layoutTime < 100, `Layout computation took ${layoutTime}ms`)
    assert.ok(layout.visibleRows.length < 100, `Should only render ${layout.visibleRows.length} rows`)
    assert.equal(layout.totalHeight, 1000 * 30) // Full height

    // Scroll to middle
    gantt.setViewport({ x: 0, y: 15000, width: 1200, height: 600 })
    const scrolledLayout = gantt.getLayout()

    // Should show different rows after scroll
    const firstVisibleRow = scrolledLayout.visibleRows[0]
    assert.ok(firstVisibleRow)
    assert.ok(firstVisibleRow.index > 400, 'Should show rows around scroll position')
  })

  test('should detect circular dependencies', () => {
    const gantt = createGantt()

    gantt.addTask({ id: 'a', name: 'A', startDate: new Date(), endDate: new Date() })
    gantt.addTask({ id: 'b', name: 'B', startDate: new Date(), endDate: new Date() })
    gantt.addTask({ id: 'c', name: 'C', startDate: new Date(), endDate: new Date() })

    gantt.addDependency({ predecessorId: 'a', successorId: 'b' })
    gantt.addDependency({ predecessorId: 'b', successorId: 'c' })

    // This should throw
    assert.throws(() => {
      gantt.addDependency({ predecessorId: 'c', successorId: 'a' })
    }, /cycle/)
  })

  test('should handle events correctly', () => {
    const gantt = createGantt()
    const events: string[] = []

    gantt.on('tasks:added', () => events.push('tasks:added'))
    gantt.on('tasks:updated', () => events.push('tasks:updated'))
    gantt.on('tasks:removed', () => events.push('tasks:removed'))
    gantt.on('dependencies:added', () => events.push('dependencies:added'))
    gantt.on('collapse:changed', () => events.push('collapse:changed'))
    gantt.on('selection:changed', () => events.push('selection:changed'))

    gantt.addTask({ id: 't1', name: 'Task 1', type: 'summary' })
    gantt.addTask({ id: 't2', name: 'Task 2', parentId: 't1', startDate: new Date(), endDate: new Date() })
    gantt.updateTask('t2', { progress: 50 })
    gantt.addDependency({ predecessorId: 't1', successorId: 't2' })
    gantt.toggleCollapse('t1')
    gantt.selectTask('t2')
    gantt.removeTask('t2')

    assert.deepEqual(events, [
      'tasks:added',
      'tasks:added',
      'tasks:updated',
      'dependencies:added',
      'collapse:changed',
      'selection:changed',
      'selection:changed', // removing a selected task deselects it
      'tasks:removed',
    ])
  })
})

describe('Integration: Critical Path with Simple FS Chains', () => {
  test('should calculate critical path for 3 tasks in FS chain', () => {
    const taskStore = new TaskStore()
    const dependencyGraph = new DependencyGraph()

    // A -> B -> C (all FS dependencies)
    taskStore.add({
      id: 'a',
      name: 'Task A',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-07'), // 3 days
    })
    taskStore.add({
      id: 'b',
      name: 'Task B',
      startDate: new Date('2024-01-04'),
      endDate: new Date('2024-01-08'), // 4 days
    })
    taskStore.add({
      id: 'c',
      name: 'Task C',
      startDate: new Date('2024-01-05'),
      endDate: new Date('2024-01-10'), // 2 days
    })

    dependencyGraph.add({ predecessorId: 'a', successorId: 'b', type: 'FS' })
    dependencyGraph.add({ predecessorId: 'b', successorId: 'c', type: 'FS' })

    const criticalPath = computeCriticalPath(taskStore, dependencyGraph)
    assert.ok(criticalPath, 'Critical path should be calculated')

    // All tasks should be on critical path
    assert.equal(criticalPath.criticalPath.length, 3, 'All 3 tasks should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('a'), 'A should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('b'), 'B should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('c'), 'C should be on critical path')

    // All tasks should have zero slack
    assert.equal(criticalPath.taskSlack.get('a'), 0, 'A should have zero slack')
    assert.equal(criticalPath.taskSlack.get('b'), 0, 'B should have zero slack')
    assert.equal(criticalPath.taskSlack.get('c'), 0, 'C should have zero slack')

    // Verify late dates equal early dates (zero slack means LS=ES, LF=EF)
    for (const taskId of ['a', 'b', 'c']) {
      const es: Date | undefined = criticalPath.earliest.get(taskId)?.startDate
      const ls: Date | undefined = criticalPath.latest.get(taskId)?.startDate

      assert.ok(es && ls, `${taskId} should have start dates`)
      assert.equal(ls.getTime(), es.getTime(), `${taskId} LS should equal ES`)
    }
  })

  test('should calculate critical path for 4 tasks in FS chain', () => {
    const taskStore = new TaskStore()
    const dependencyGraph = new DependencyGraph()

    // A -> B -> C -> D (all FS dependencies)
    taskStore.add({
      id: 'a',
      name: 'Task A',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-03'), // 2 days
    })
    taskStore.add({
      id: 'b',
      name: 'Task B',
      startDate: new Date('2024-01-03'),
      endDate: new Date('2024-01-06'), // 3 days
    })
    taskStore.add({
      id: 'c',
      name: 'Task C',
      startDate: new Date('2024-01-06'),
      endDate: new Date('2024-01-10'), // 4 days
    })
    taskStore.add({
      id: 'd',
      name: 'Task D',
      startDate: new Date('2024-01-10'),
      endDate: new Date('2024-01-11'), // 1 day
    })

    dependencyGraph.add({ predecessorId: 'a', successorId: 'b', type: 'FS' })
    dependencyGraph.add({ predecessorId: 'b', successorId: 'c', type: 'FS' })
    dependencyGraph.add({ predecessorId: 'c', successorId: 'd', type: 'FS' })

    const criticalPath = computeCriticalPath(taskStore, dependencyGraph)
    assert.ok(criticalPath, 'Critical path should be calculated')

    // All 4 tasks should be on critical path
    assert.equal(criticalPath.criticalPath.length, 4, 'All 4 tasks should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('a'), 'A should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('b'), 'B should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('c'), 'C should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('d'), 'D should be on critical path')

    // All tasks should have zero slack
    assert.equal(criticalPath.taskSlack.get('a'), 0, 'A should have zero slack')
    assert.equal(criticalPath.taskSlack.get('b'), 0, 'B should have zero slack')
    assert.equal(criticalPath.taskSlack.get('c'), 0, 'C should have zero slack')
    assert.equal(criticalPath.taskSlack.get('d'), 0, 'D should have zero slack')

    // Verify late dates equal early dates
    for (const taskId of ['a', 'b', 'c', 'd']) {
      const es: Date | undefined = criticalPath.earliest.get(taskId)?.startDate
      const ls: Date | undefined= criticalPath.latest.get(taskId)?.startDate

      assert.equal(ls?.getTime(), es?.getTime(), `${taskId} LS should equal ES`)
    }
  })

  test('should identify non-critical task in parallel with FS chain', () => {
    const taskStore = new TaskStore()
    const dependencyGraph = new DependencyGraph()

    // A -> B -> C (critical path: 3 + 4 + 2 = 9 days)
    // A -> D -> C (D is only 2 days, so D has slack)
    //
    //     A (3d)
    //       ├── B (4d) ──→ C (2d)
    //       └── D (2d) ──→ C

    taskStore.add({
      id: 'a',
      name: 'Task A',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-04'), // 3 days
    })
    taskStore.add({
      id: 'b',
      name: 'Task B',
      startDate: new Date('2024-01-04'),
      endDate: new Date('2024-01-08'), // 4 days
    })
    taskStore.add({
      id: 'c',
      name: 'Task C',
      startDate: new Date('2024-01-08'),
      endDate: new Date('2024-01-10'), // 2 days
    })
    taskStore.add({
      id: 'd',
      name: 'Task D',
      startDate: new Date('2024-01-04'),
      endDate: new Date('2024-01-06'), // 2 days (shorter than B)
    })

    dependencyGraph.add({ predecessorId: 'a', successorId: 'b', type: 'FS' })
    dependencyGraph.add({ predecessorId: 'a', successorId: 'd', type: 'FS' })
    dependencyGraph.add({ predecessorId: 'b', successorId: 'c', type: 'FS' })
    dependencyGraph.add({ predecessorId: 'd', successorId: 'c', type: 'FS' })

    const criticalPath = computeCriticalPath(taskStore, dependencyGraph)
    assert.ok(criticalPath, 'Critical path should be calculated')

    // A, B, C should be on critical path
    assert.ok(criticalPath.criticalPath.includes('a'), 'A should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('b'), 'B should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('c'), 'C should be on critical path')

    // D should NOT be on critical path
    assert.ok(!criticalPath.criticalPath.includes('d'), 'D should NOT be on critical path')

    // A, B, C should have zero slack
    assert.equal(criticalPath.taskSlack.get('a'), 0, 'A should have zero slack')
    assert.equal(criticalPath.taskSlack.get('b'), 0, 'B should have zero slack')
    assert.equal(criticalPath.taskSlack.get('c'), 0, 'C should have zero slack')

    // D should have positive slack (B is 4 days, D is 2 days, so 2 days slack)
    const dSlack = criticalPath.taskSlack.get('d')
    const MS_PER_DAY = 24 * 60 * 60 * 1000
    assert.equal(dSlack, 2 * MS_PER_DAY, 'D should have 2 days slack')

    // Verify D's late start is later than early start
    const dES = criticalPath.earliest.get('d')?.startDate
    const dLS = criticalPath.latest.get('d')?.startDate
    assert.ok(dES && dLS, 'D should have start dates')
    assert.ok(dLS.getTime() > dES.getTime(), 'D LS should be later than ES')
  })
})

describe('Integration: Critical Path with Nested Hierarchies', () => {
  test('should calculate critical path correctly with 2-level hierarchy', () => {
    // Structure:
    // Summary1
    //   ├── Task A (3 days)
    //   └── Task B (5 days) <- longer, determines summary end
    // Summary2
    //   └── Task C (4 days)
    // Dependencies: A -> C (FS)
    //
    // Critical path should be: A -> C (not B, even though B is longer)
    // Because A's finish constrains C's start

    const taskStore = new TaskStore()
    const dependencyGraph = new DependencyGraph()

    // Level 0: Summaries
    taskStore.add({ id: 'summary1', name: 'Summary 1', type: 'summary' })
    taskStore.add({ id: 'summary2', name: 'Summary 2', type: 'summary' })

    // Level 1: Tasks under Summary1
    taskStore.add({
      id: 'a',
      name: 'Task A',
      parentId: 'summary1',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-04'), // 3 days
    })
    taskStore.add({
      id: 'b',
      name: 'Task B',
      parentId: 'summary1',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-06'), // 5 days (longer than A)
    })

    // Level 1: Task under Summary2
    taskStore.add({
      id: 'c',
      name: 'Task C',
      parentId: 'summary2',
      startDate: new Date('2024-01-04'),
      endDate: new Date('2024-01-08'), // 4 days
    })

    // Dependency: A -> C
    dependencyGraph.add({ predecessorId: 'a', successorId: 'c', type: 'FS' })

    const criticalPath = computeCriticalPath(taskStore, dependencyGraph)
    assert.ok(criticalPath, 'Critical path should be calculated')

    // A and C should be on critical path (they form a connected component)
    assert.ok(criticalPath.criticalPath.includes('a'), 'Task A should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('c'), 'Task C should be on critical path')

    // A and C should have zero slack within their component
    assert.equal(criticalPath.taskSlack.get('a'), 0, 'Task A should have zero slack')
    assert.equal(criticalPath.taskSlack.get('c'), 0, 'Task C should have zero slack')
  })

  test('should calculate critical path correctly with 3-level hierarchy', () => {
    // Structure:
    // Root (summary)
    //   ├── Phase1 (summary)
    //   │     ├── Task A (2 days)
    //   │     └── Task B (4 days)
    //   └── Phase2 (summary)
    //         ├── Task C (3 days)
    //         └── Task D (2 days)
    //
    // Dependencies: A -> C, B -> D
    // Longest path: B -> D (4 + 2 = 6 days)
    // A -> C path: 2 + 3 = 5 days

    const taskStore = new TaskStore()
    const dependencyGraph = new DependencyGraph()

    // Level 0
    taskStore.add({ id: 'root', name: 'Root Project', type: 'summary' })

    // Level 1
    taskStore.add({ id: 'phase1', name: 'Phase 1', type: 'summary', parentId: 'root' })
    taskStore.add({ id: 'phase2', name: 'Phase 2', type: 'summary', parentId: 'root' })

    // Level 2 under Phase1
    taskStore.add({
      id: 'a',
      name: 'Task A',
      parentId: 'phase1',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-03'), // 2 days
    })
    taskStore.add({
      id: 'b',
      name: 'Task B',
      parentId: 'phase1',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-05'), // 4 days
    })

    // Level 2 under Phase2
    taskStore.add({
      id: 'c',
      name: 'Task C',
      parentId: 'phase2',
      startDate: new Date('2024-01-03'),
      endDate: new Date('2024-01-06'), // 3 days
    })
    taskStore.add({
      id: 'd',
      name: 'Task D',
      parentId: 'phase2',
      startDate: new Date('2024-01-05'),
      endDate: new Date('2024-01-07'), // 2 days
    })

    // Dependencies
    dependencyGraph.add({ predecessorId: 'a', successorId: 'c', type: 'FS' })
    dependencyGraph.add({ predecessorId: 'b', successorId: 'd', type: 'FS' })

    const criticalPath = computeCriticalPath(taskStore, dependencyGraph)
    assert.ok(criticalPath, 'Critical path should be calculated')

    // A -> C and B -> D are TWO SEPARATE connected components (no dependency between them)
    // Within each component, all tasks are critical

    // Component 1: A -> C (both critical within their component)
    assert.ok(criticalPath.criticalPath.includes('a'), 'Task A should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('c'), 'Task C should be on critical path')
    assert.equal(criticalPath.taskSlack.get('a'), 0, 'Task A should have zero slack')
    assert.equal(criticalPath.taskSlack.get('c'), 0, 'Task C should have zero slack')

    // Component 2: B -> D (both critical within their component)
    assert.ok(criticalPath.criticalPath.includes('b'), 'Task B should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('d'), 'Task D should be on critical path')
    assert.equal(criticalPath.taskSlack.get('b'), 0, 'Task B should have zero slack')
    assert.equal(criticalPath.taskSlack.get('d'), 0, 'Task D should have zero slack')
  })

  test('should handle dependencies between tasks at different hierarchy levels', () => {
    // Structure:
    // Summary1
    //   └── Task A (3 days)
    // Task B (4 days) - root level task
    // Summary2
    //   └── Task C (2 days)
    //
    // Dependencies: A -> B -> C
    // All should be on critical path

    const taskStore = new TaskStore()
    const dependencyGraph = new DependencyGraph()

    taskStore.add({ id: 'summary1', name: 'Summary 1', type: 'summary' })
    taskStore.add({
      id: 'a',
      name: 'Task A',
      parentId: 'summary1',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-04'),
    })

    taskStore.add({
      id: 'b',
      name: 'Task B',
      startDate: new Date('2024-01-04'),
      endDate: new Date('2024-01-08'),
    })

    taskStore.add({ id: 'summary2', name: 'Summary 2', type: 'summary' })
    taskStore.add({
      id: 'c',
      name: 'Task C',
      parentId: 'summary2',
      startDate: new Date('2024-01-08'),
      endDate: new Date('2024-01-10'),
    })

    dependencyGraph.add({ predecessorId: 'a', successorId: 'b', type: 'FS' })
    dependencyGraph.add({ predecessorId: 'b', successorId: 'c', type: 'FS' })

    const criticalPath = computeCriticalPath(taskStore, dependencyGraph)
    assert.ok(criticalPath, 'Critical path should be calculated')

    // All leaf tasks should be on critical path (linear chain)
    assert.ok(criticalPath.criticalPath.includes('a'), 'Task A should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('b'), 'Task B should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('c'), 'Task C should be on critical path')

    // All leaf tasks should have zero slack
    assert.equal(criticalPath.taskSlack.get('a'), 0, 'Task A should have zero slack')
    assert.equal(criticalPath.taskSlack.get('b'), 0, 'Task B should have zero slack')
    assert.equal(criticalPath.taskSlack.get('c'), 0, 'Task C should have zero slack')
  })

  test('should handle SS dependency in nested structure', () => {
    // This tests the fix for SS dependencies where the predecessor
    // determines project end
    //
    // Structure:
    // Summary
    //   ├── Task A (5 days) - determines project end
    //   └── Task B (3 days) - SS dependency from A
    //
    // A -> B (SS): B must start when A starts
    // A determines projectEnd, so A should be critical

    const taskStore = new TaskStore()
    const dependencyGraph = new DependencyGraph()

    taskStore.add({ id: 'summary', name: 'Summary', type: 'summary' })
    taskStore.add({
      id: 'a',
      name: 'Task A',
      parentId: 'summary',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-06'), // 5 days
    })
    taskStore.add({
      id: 'b',
      name: 'Task B',
      parentId: 'summary',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-04'), // 3 days
    })

    dependencyGraph.add({ predecessorId: 'a', successorId: 'b', type: 'SS' })

    const criticalPath = computeCriticalPath(taskStore, dependencyGraph)
    assert.ok(criticalPath, 'Critical path should be calculated')

    // A determines project end, so A must be critical
    assert.equal(criticalPath.taskSlack.get('a'), 0, 'Task A should have zero slack (critical)')
    assert.ok(criticalPath.criticalPath.includes('a'), 'Task A should be on critical path')

    // B has slack (can slide without affecting project end)
    const bSlack = criticalPath.taskSlack.get('b')
    assert.ok(bSlack !== undefined && bSlack > 0, 'Task B should have positive slack')
  })

  test('should handle complex nested structure with multiple dependency types', () => {
    // Structure:
    // Project (summary)
    //   ├── Design (summary)
    //   │     ├── Research (3 days)
    //   │     └── Mockups (4 days)
    //   ├── Development (summary)
    //   │     ├── Backend (6 days)
    //   │     └── Frontend (5 days)
    //   └── Testing (3 days)
    //
    // Dependencies:
    // Research -> Mockups (FS)
    // Mockups -> Backend (FS)
    // Mockups -> Frontend (SS) - Frontend starts when Mockups starts
    // Backend -> Testing (FS)
    // Frontend -> Testing (FS)
    //
    // Critical path: Research -> Mockups -> Backend -> Testing
    // (Frontend is shorter and has slack)

    const taskStore = new TaskStore()
    const dependencyGraph = new DependencyGraph()

    // Structure
    taskStore.add({ id: 'project', name: 'Project', type: 'summary' })
    taskStore.add({ id: 'design', name: 'Design', type: 'summary', parentId: 'project' })
    taskStore.add({ id: 'dev', name: 'Development', type: 'summary', parentId: 'project' })

    taskStore.add({
      id: 'research',
      name: 'Research',
      parentId: 'design',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-04'), // 3 days
    })
    taskStore.add({
      id: 'mockups',
      name: 'Mockups',
      parentId: 'design',
      startDate: new Date('2024-01-04'),
      endDate: new Date('2024-01-08'), // 4 days
    })
    taskStore.add({
      id: 'backend',
      name: 'Backend',
      parentId: 'dev',
      startDate: new Date('2024-01-08'),
      endDate: new Date('2024-01-14'), // 6 days
    })
    taskStore.add({
      id: 'frontend',
      name: 'Frontend',
      parentId: 'dev',
      startDate: new Date('2024-01-04'),
      endDate: new Date('2024-01-09'), // 5 days
    })
    taskStore.add({
      id: 'testing',
      name: 'Testing',
      parentId: 'project',
      startDate: new Date('2024-01-14'),
      endDate: new Date('2024-01-17'), // 3 days
    })

    // Dependencies
    dependencyGraph.add({ predecessorId: 'research', successorId: 'mockups', type: 'FS' })
    dependencyGraph.add({ predecessorId: 'mockups', successorId: 'backend', type: 'FS' })
    dependencyGraph.add({ predecessorId: 'mockups', successorId: 'frontend', type: 'SS' })
    dependencyGraph.add({ predecessorId: 'backend', successorId: 'testing', type: 'FS' })
    dependencyGraph.add({ predecessorId: 'frontend', successorId: 'testing', type: 'FS' })

    const criticalPath = computeCriticalPath(taskStore, dependencyGraph)
    assert.ok(criticalPath, 'Critical path should be calculated')

    // Critical path: Research -> Mockups -> Backend -> Testing
    assert.ok(criticalPath.criticalPath.includes('research'), 'Research should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('mockups'), 'Mockups should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('backend'), 'Backend should be on critical path')
    assert.ok(criticalPath.criticalPath.includes('testing'), 'Testing should be on critical path')

    // Frontend has slack (SS from mockups, shorter than backend path)
    const frontendSlack = criticalPath.taskSlack.get('frontend')
    assert.ok(frontendSlack !== undefined && frontendSlack > 0, 'Frontend should have positive slack')
  })
})
