import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import type { IDependencyInput, ITaskInput } from '@/types'

import { GanttController } from '@/controller'
import { TaskStore } from '@/core'
import { scheduleTasks, startsTooEarly } from '@/scheduling'

type Dates = [startDate: string, endDate: string]

const task = (id: string, startDate: string, endDate: string, rest: Partial<ITaskInput> = {}): ITaskInput => ({
  id,
  name: id,
  startDate,
  endDate,
  ...rest,
})

const summary = (id: string): ITaskInput => ({ id, name: id, type: 'summary' })

const link = (predecessorId: string, successorId: string, rest: Partial<IDependencyInput> = {}): IDependencyInput => ({
  predecessorId,
  successorId,
  ...rest,
})

/** 1 January 2024 is a Monday */
describe('scheduleTasks()', () => {
  const create = (tasks: ITaskInput[], links: IDependencyInput[], holidays: Date[] = []) => {
    const taskStore = new TaskStore()
    const gantt = new GanttController({ taskStore, timeline: { workingDays: [1, 2, 3, 4, 5], holidays } })
    gantt.addTasks(tasks)
    gantt.addDependencies(links)
    return { gantt, taskStore }
  }

  const schedule = ({ gantt, taskStore }: ReturnType<typeof create>, ...taskIds: string[]): Record<string, Dates> =>
    Object.fromEntries(
      scheduleTasks(gantt, taskStore, taskIds).map((id) => {
        const { startDate, endDate } = taskStore.getTaskDates(id)!
        return [id, [startDate.toISOString().slice(0, 10), endDate.toISOString().slice(0, 10)]]
      })
    )

  test('should move a chain over days off and keep the durations', () => {
    const tasks = [
      task('a', '2024-01-01', '2024-01-06'),
      task('b', '2024-01-04', '2024-01-06'),
      task('c', '2024-01-05', '2024-01-06'),
    ]
    const links = [link('a', 'b'), link('b', 'c')]

    assert.deepEqual(schedule(create(tasks, links), 'a'), {
      b: ['2024-01-08', '2024-01-10'],
      c: ['2024-01-10', '2024-01-11'],
    })
    assert.deepEqual(schedule(create(tasks, links, [new Date('2024-01-08')]), 'a'), {
      b: ['2024-01-09', '2024-01-11'],
      c: ['2024-01-11', '2024-01-12'],
    })
  })

  test('should only move tasks as far as needed and keep the gaps', () => {
    const tasks = [
      task('a', '2024-01-01', '2024-01-04'),
      task('b', '2024-01-03', '2024-01-04'),
      task('c', '2024-01-10', '2024-01-11'),
    ]
    assert.deepEqual(schedule(create(tasks, [link('a', 'b'), link('b', 'c')]), 'a'), {
      b: ['2024-01-04', '2024-01-05'],
    })
  })

  test.each<[IDependencyInput['type'], number, Dates]>([
    ['FS', 0, ['2024-01-05', '2024-01-09']],
    ['FS', 1, ['2024-01-08', '2024-01-10']],
    ['FS', -1, ['2024-01-04', '2024-01-06']],
    ['SS', 0, ['2024-01-03', '2024-01-05']],
    ['FF', 0, ['2024-01-03', '2024-01-05']],
    ['SF', 2, ['2024-01-03', '2024-01-05']],
  ])('should respect %s with a lag of %i days', (type, lag, expected) => {
    const tasks = [task('a', '2024-01-03', '2024-01-05'), task('b', '2024-01-01', '2024-01-03')]
    assert.deepEqual(schedule(create(tasks, [link('a', 'b', { type, lag })]), 'a'), { b: expected })
  })

  test('should wait for the last of the predecessors', () => {
    const tasks = [
      task('a', '2024-01-01', '2024-01-03'),
      task('b', '2024-01-02', '2024-01-04'),
      task('c', '2024-01-02', '2024-01-03'),
    ]
    assert.deepEqual(schedule(create(tasks, [link('a', 'c'), link('a', 'b'), link('b', 'c')]), 'a'), {
      b: ['2024-01-03', '2024-01-05'],
      c: ['2024-01-05', '2024-01-06'],
    })
  })

  test('should move the changed task back after its predecessor', () => {
    const tasks = [task('a', '2024-01-01', '2024-01-04'), task('b', '2024-01-02', '2024-01-03')]
    assert.deepEqual(schedule(create(tasks, [link('a', 'b')]), 'b'), { b: ['2024-01-04', '2024-01-05'] })
  })

  test('should not move pinned and started tasks', () => {
    const tasks = [
      task('a', '2024-01-01', '2024-01-04'),
      task('pinned', '2024-01-02', '2024-01-05', { pinned: true }),
      task('started', '2024-01-02', '2024-01-03', { progress: 10 }),
      { ...task('milestone', '2024-01-02', '2024-01-02'), type: 'milestone' as const },
    ]
    const chart = create(tasks, [link('a', 'pinned'), link('a', 'started'), link('pinned', 'milestone')])

    assert.deepEqual(schedule(chart, 'a'), { milestone: ['2024-01-05', '2024-01-05'] })
    assert.equal(startsTooEarly(chart.gantt, chart.taskStore, 'pinned'), true)
    assert.equal(startsTooEarly(chart.gantt, chart.taskStore, 'a'), false)
  })

  describe('with a summary', () => {
    const links = [link('a', 's'), link('s', 'z')]
    const createTasks = (aEnd: string, xStart: string, xEnd: string) => [
      task('a', '2024-01-01', aEnd),
      summary('s'),
      task('x', xStart, xEnd, { parentId: 's' }),
      task('y', '2024-01-05', '2024-01-06', { parentId: 's' }),
      task('z', '2024-01-08', '2024-01-09'),
    ]

    test('should move its subtasks together and then the tasks after it', () => {
      assert.deepEqual(schedule(create(createTasks('2024-01-05', '2024-01-03', '2024-01-04'), links), 'a'), {
        x: ['2024-01-05', '2024-01-06'],
        y: ['2024-01-09', '2024-01-10'],
        z: ['2024-01-10', '2024-01-11'],
      })
    })

    test('should only move back the subtask that was changed', () => {
      assert.deepEqual(schedule(create(createTasks('2024-01-04', '2024-01-02', '2024-01-03'), links), 'x'), {
        x: ['2024-01-04', '2024-01-05'],
      })
    })

    test('should move the tasks after it when a subtask ends later', () => {
      assert.deepEqual(schedule(create(createTasks('2024-01-02', '2024-01-03', '2024-01-10'), links), 'x'), {
        z: ['2024-01-10', '2024-01-11'],
      })
    })

    test('should throw and move nothing when summaries depend on each other through their subtasks', () => {
      const tasks = [
        summary('s1'),
        task('x', '2024-01-01', '2024-01-02', { parentId: 's1' }),
        summary('s2'),
        task('y', '2024-01-01', '2024-01-02', { parentId: 's2' }),
      ]
      const chart = create(tasks, [link('s1', 's2'), link('y', 'x')])
      const getStarts = () => ['x', 'y'].map((id) => chart.taskStore.getTaskDates(id)!.startDate)
      const starts = getStarts()

      assert.throws(() => schedule(chart, 'x'), /circle/)
      assert.deepEqual(getStarts(), starts)
    })
  })
})
