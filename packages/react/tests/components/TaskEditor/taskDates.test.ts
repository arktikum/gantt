import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import {
  applyDraft,
  getNewDeadline,
  takesWholeDays,
  toLocalDate,
  toUtcDate,
} from '@/components/TaskEditor/taskDates.ts'

describe('toLocalDate', () => {
  test('should keep the day and the time of the chart', () => {
    const local = toLocalDate(new Date('2024-01-05T23:30Z'))
    assert.deepEqual([local.getDate(), local.getHours(), local.getMinutes()], [5, 23, 30])
    assert.equal(toUtcDate(local).toISOString(), '2024-01-05T23:30:00.000Z')
  })
})

describe('takesWholeDays', () => {
  test.each([
    ['2024-01-05T00:00Z', '2024-01-06T00:00Z', true],
    ['2024-01-05T09:00Z', '2024-01-06T00:00Z', false],
    ['2024-01-05T00:00Z', '2024-01-05T00:00Z', false],
  ])('%s - %s: %s', (startDate, endDate, expected) => {
    assert.equal(takesWholeDays({ startDate: new Date(startDate), endDate: new Date(endDate) }), expected)
  })
})

describe('applyDraft', () => {
  test('should give a milestone one day after its new date', () => {
    const date = new Date('2024-01-05')
    assert.deepEqual(applyDraft({ startDate: date, endDate: date }, { startDate: new Date('2024-02-01') }), {
      startDate: new Date('2024-02-01'),
      endDate: new Date('2024-02-02'),
    })
  })
})

describe('getNewDeadline', () => {
  const midnight = new Date('2024-03-02T00:00Z')
  const withTime = new Date('2024-03-01T17:00Z')

  test('should include the entered day', () => {
    assert.deepEqual(getNewDeadline('2024-03-01', undefined), midnight)
    assert.deepEqual(getNewDeadline('2024-03-05', midnight), new Date('2024-03-06T00:00Z'))
  })

  test('should keep the time, or use the entered one', () => {
    assert.deepEqual(getNewDeadline('2024-03-05', withTime), new Date('2024-03-05T17:00Z'))
    assert.deepEqual(getNewDeadline('2024-03-05T12:00', withTime), new Date('2024-03-05T12:00Z'))
  })

  test('should remove the deadline', () => {
    assert.equal(getNewDeadline('', midnight), null)
  })
})
