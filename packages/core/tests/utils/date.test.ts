import assert from 'node:assert/strict'
import { afterEach, describe, test, vi } from 'vitest'

import { isToday } from '@/utils/date.ts'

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
