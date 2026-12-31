import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import { getColumnUpdate } from '@/components/TaskList/columnValues.ts'

describe('getColumnUpdate', () => {
  const wholeDays = { startDate: new Date('2024-01-05T00:00Z'), endDate: new Date('2024-01-08T00:00Z') }
  const withTime = { startDate: new Date('2024-01-05T09:00Z'), endDate: new Date('2024-01-07T17:00Z') }

  test('should move a task to a new start and keep its duration', () => {
    assert.deepEqual(getColumnUpdate('start', '2024-02-01', wholeDays), {
      startDate: new Date('2024-02-01T00:00Z'),
      endDate: new Date('2024-02-04T00:00Z'),
    })
    assert.deepEqual(getColumnUpdate('start', '2024-02-01', withTime), {
      startDate: new Date('2024-02-01T09:00Z'),
      endDate: new Date('2024-02-03T17:00Z'),
    })
  })

  test('should include the entered last day', () => {
    assert.deepEqual(getColumnUpdate('end', '2024-01-10', wholeDays), { endDate: new Date('2024-01-11T00:00Z') })
    assert.deepEqual(getColumnUpdate('end', '2024-01-10', withTime), { endDate: new Date('2024-01-10T17:00Z') })
  })

  test('should ignore an end before the start', () => {
    assert.deepEqual(getColumnUpdate('end', '2024-01-05', wholeDays), { endDate: new Date('2024-01-06T00:00Z') })
    assert.deepEqual(getColumnUpdate('end', '2024-01-04', wholeDays), {})
  })
})
