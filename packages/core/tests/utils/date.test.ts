import assert from 'node:assert/strict'
import { afterEach, describe, test, vi } from 'vitest'

import { getLastDay, isToday, toDay } from '@/utils/date.ts'

describe('isToday()', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  test.each([
    ['America/New_York', '20:00', '2024-01-16T01:00:00Z'],
    ['Asia/Tokyo', '08:00', '2024-01-14T23:00:00Z'],
  ])('should be January 15 in %s at %s local time', (timeZone, _localTime, now) => {
    vi.stubEnv('TZ', timeZone)
    vi.useFakeTimers({ now: new Date(now) })

    assert.equal(isToday(new Date('2024-01-14')), false)
    assert.equal(isToday(new Date('2024-01-15')), true)
    assert.equal(isToday(new Date('2024-01-16')), false)
  })
})

describe('getLastDay()', () => {
  test.each([
    ['the day before an end at midnight', '2024-01-01T00:00Z', '2024-01-06T00:00Z', '2024-01-05'],
    ['the day of an end during the day', '2024-01-01T00:00Z', '2024-01-06T17:00Z', '2024-01-06'],
    ['the day of a milestone', '2024-01-06T00:00Z', '2024-01-06T00:00Z', '2024-01-06'],
  ])('should be %s', (_name, startDate, endDate, expected) => {
    const lastDay = getLastDay({ startDate: new Date(startDate), endDate: new Date(endDate) })
    assert.equal(toDay(lastDay), expected)
  })
})
