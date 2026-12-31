import { WorkingCalendar } from '@arktikum/gantt-core'
import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import { getColumnUpdate } from '@/components/TaskList/columnValues.ts'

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
