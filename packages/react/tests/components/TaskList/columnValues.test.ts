import { WorkingCalendar } from '@arktikum/gantt-core'
import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import { getColumnUpdate, getDelay, getShownEnd } from '@/components/TaskList/columnValues.ts'

describe('getColumnUpdate', () => {
  const calendar = new WorkingCalendar({ workingDays: [1, 2, 3, 4, 5], holidays: [] })
  const wholeDays = { startDate: new Date('2024-01-08T00:00Z'), endDate: new Date('2024-01-11T00:00Z') }
  const withTime = { startDate: new Date('2024-01-08T09:00Z'), endDate: new Date('2024-01-10T17:00Z') }

  test('should move a task to a new start and keep its working days', () => {
    assert.deepEqual(getColumnUpdate('start', '2024-02-02', wholeDays, calendar), {
      startDate: new Date('2024-02-02T00:00Z'),
      endDate: new Date('2024-02-07T00:00Z'),
    })
    assert.deepEqual(getColumnUpdate('start', '2024-02-02', withTime, calendar), {
      startDate: new Date('2024-02-02T09:00Z'),
      endDate: new Date('2024-02-06T17:00Z'),
    })
  })

  test('should include the entered last day', () => {
    assert.deepEqual(getColumnUpdate('end', '2024-01-12', wholeDays, calendar), {
      endDate: new Date('2024-01-13T00:00Z'),
    })
    assert.deepEqual(getColumnUpdate('end', '2024-01-12', withTime, calendar), {
      endDate: new Date('2024-01-12T17:00Z'),
    })
  })

  test('should use an entered time', () => {
    assert.deepEqual(getColumnUpdate('start', '2024-02-02T14:20', withTime, calendar), {
      startDate: new Date('2024-02-02T14:20Z'),
      endDate: new Date('2024-02-06T22:20Z'),
    })
    assert.deepEqual(getColumnUpdate('end', '2024-01-12T14:20', withTime, calendar), {
      endDate: new Date('2024-01-12T14:20Z'),
    })
  })

  test('should ignore an end before the start', () => {
    assert.deepEqual(getColumnUpdate('end', '2024-01-08', wholeDays, calendar), {
      endDate: new Date('2024-01-09T00:00Z'),
    })
    assert.deepEqual(getColumnUpdate('end', '2024-01-07', wholeDays, calendar), {})
  })

  test('should change the end for a new duration', () => {
    assert.deepEqual(getColumnUpdate('duration', '6', wholeDays, calendar), { endDate: new Date('2024-01-16T00:00Z') })
    assert.deepEqual(getColumnUpdate('duration', '0', wholeDays, calendar), {})
    assert.deepEqual(getColumnUpdate('duration', '1000000000', wholeDays, calendar), {})
  })
})

test('getShownEnd should return the last day, or the exact time', () => {
  const until = (endDate: string) => getShownEnd({ startDate: new Date('2024-01-08'), endDate: new Date(endDate) })
  assert.deepEqual(until('2024-01-11T00:00Z'), new Date('2024-01-10T00:00Z'))
  assert.deepEqual(until('2024-01-10T17:00Z'), new Date('2024-01-10T17:00Z'))
})

describe('getDelay', () => {
  const calendar = new WorkingCalendar({ workingDays: [1, 2, 3, 4, 5], holidays: [new Date('2024-01-15')] })
  const until = (endDate: string) => ({ startDate: new Date('2024-01-08'), endDate: new Date(endDate) })

  /** Saved until the end of Friday, January 12 */
  test.each([
    ['the same end', '2024-01-13', 0],
    ['an end on the weekend after it', '2024-01-14', 0],
    ['a later end, without days off', '2024-01-18', 2],
    ['an earlier end', '2024-01-10', -3],
  ])('should be right for %s', (_name, endDate, expected) => {
    assert.equal(getDelay(until(endDate), until('2024-01-13'), calendar), expected)
  })
})
