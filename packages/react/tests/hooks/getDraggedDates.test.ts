import type { ITimelineConfig, TimeScaleUnit } from '@arktikum/gantt-core'

import { TimelineCalculator, WorkingCalendar } from '@arktikum/gantt-core'
import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import type { DragType } from '@/hooks/useDrag.ts'

import { getDraggedDates } from '@/hooks/getDraggedDates.ts'

interface DragOptions {
  start?: string
  end?: string
  unit?: TimeScaleUnit
  snapTo?: ITimelineConfig['snapTo'] | null
  workingDays?: number[]
}

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]

function drag(
  type: DragType,
  deltaX: number,
  { start = '2024-01-10', end = '2024-01-13', unit = 'day', snapTo = 'day', workingDays = EVERY_DAY }: DragOptions = {}
) {
  const timeline = new TimelineCalculator({
    startDate: new Date('2024-01-01'),
    endDate: new Date('2024-12-31'),
    unit,
    pixelsPerUnit: 40,
    snapTo: snapTo ?? undefined,
  })
  const calendar = new WorkingCalendar({ workingDays, holidays: [] })
  const state = {
    taskId: 't1',
    type,
    startX: 0,
    initialStartDate: new Date(start),
    initialEndDate: new Date(end),
    active: true,
  }
  const { startDate, endDate } = getDraggedDates(timeline, calendar, state, deltaX)
  return [startDate.toISOString(), endDate.toISOString()]
}

function dates(start: string, end: string) {
  return [new Date(start).toISOString(), new Date(end).toISOString()]
}

describe('getDraggedDates()', () => {
  test('should not snap when snapTo is not set', () => {
    const options = { snapTo: null }
    assert.deepEqual(drag('move', 30, options), dates('2024-01-10T18:00Z', '2024-01-13T18:00Z'))
    assert.deepEqual(drag('resize-start', 30, options), dates('2024-01-10T18:00Z', '2024-01-13'))
    assert.deepEqual(drag('resize-end', 30, options), dates('2024-01-10', '2024-01-13T18:00Z'))
  })

  test('should snap a moved task to the nearest day', () => {
    assert.deepEqual(drag('move', 19), dates('2024-01-10', '2024-01-13'))
    assert.deepEqual(drag('move', 21), dates('2024-01-11', '2024-01-14'))
    assert.deepEqual(drag('move', -21), dates('2024-01-09', '2024-01-12'))
  })

  test('should keep the working days of a moved task and not start it on a day off', () => {
    const options = { workingDays: [1, 2, 3, 4, 5] }
    assert.deepEqual(drag('move', 80, options), dates('2024-01-12', '2024-01-17'))
    assert.deepEqual(drag('move', 120, options), dates('2024-01-15', '2024-01-18'))
    assert.deepEqual(drag('move', -120, options), dates('2024-01-05', '2024-01-10'))
    assert.deepEqual(drag('resize-end', 40, options), dates('2024-01-10', '2024-01-14'))
  })

  test('should not cut the days off at the end when the start snaps back', () => {
    const options = { workingDays: [1, 2, 3, 4, 5], start: '2024-01-11', end: '2024-01-15' }
    assert.deepEqual(drag('move', 6, options), dates('2024-01-11', '2024-01-15'))
  })

  test('should snap a moved task to the nearest hour', () => {
    assert.deepEqual(
      drag('move', 50, { unit: 'hour', snapTo: 'hour' }),
      dates('2024-01-10T01:00Z', '2024-01-13T01:00Z')
    )
  })

  test.each<TimeScaleUnit>(['hour', 'day', 'week', 'month', 'quarter', 'year'])(
    'should keep the length of a moved task in the %s scale',
    (unit) => {
      for (const snapTo of [null, 'hour', 'day'] as const) {
        for (let deltaX = -30; deltaX <= 100; deltaX++) {
          const options = { start: '2024-01-30T09:00Z', end: '2024-03-02T17:00Z', unit, snapTo }
          const [start, end] = drag('move', deltaX, options)
          assert.equal(
            new Date(end!).getTime() - new Date(start!).getTime(),
            new Date(options.end).getTime() - new Date(options.start).getTime()
          )
        }
      }
    }
  )

  test.each<DragType>(['move', 'resize-start', 'resize-end'])(
    'should restore the original dates when a %s returns to its start',
    (type) => {
      const options = { start: '2024-01-10T09:00Z', end: '2024-01-10T17:00Z' }
      assert.deepEqual(drag(type, 0, options), dates(options.start, options.end))
    }
  )

  test('should snap only the resized end', () => {
    const options = { start: '2024-01-10T09:00Z', end: '2024-01-13T17:00Z' }
    assert.deepEqual(drag('resize-start', -40, options), dates('2024-01-09', '2024-01-13T17:00Z'))
    assert.deepEqual(drag('resize-end', 40, options), dates('2024-01-10T09:00Z', '2024-01-15'))
  })

  test('should leave at least one day when resizing past the other end', () => {
    assert.deepEqual(drag('resize-start', 500), dates('2024-01-12', '2024-01-13'))
    assert.deepEqual(drag('resize-end', -500), dates('2024-01-10', '2024-01-11'))
  })

  test('should not empty a task that is shorter than a day', () => {
    const options = { start: '2024-01-10T14:00Z', end: '2024-01-10T17:00Z' }
    assert.deepEqual(drag('resize-start', 1, options), dates('2024-01-10', '2024-01-10T17:00Z'))
    assert.deepEqual(drag('resize-end', -1, options), dates('2024-01-10T14:00Z', '2024-01-11'))
  })
})
