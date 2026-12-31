import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import { getLastDay } from '@/components/TaskList/getLastDay.ts'

describe('getLastDay', () => {
  test.each([
    ['the day before an end at midnight', '2024-01-01T00:00Z', '2024-01-06T00:00Z', '2024-01-05'],
    ['the day of an end during the day', '2024-01-01T00:00Z', '2024-01-06T17:00Z', '2024-01-06'],
    ['the day of a milestone', '2024-01-06T00:00Z', '2024-01-06T00:00Z', '2024-01-06'],
  ])('should be %s', (_name, startDate, endDate, expected) => {
    const lastDay = getLastDay({ startDate: new Date(startDate), endDate: new Date(endDate) })
    assert.equal(lastDay.toISOString().slice(0, 10), expected)
  })
})
