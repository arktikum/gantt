import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import type { ITaskInput } from '@/types'

import { WorkingCalendar } from '@/calculations'
import { isLate } from '@/calculations/isLate'
import { TaskStore } from '@/core'

describe('isLate', () => {
  const calendar = new WorkingCalendar({ workingDays: [1, 2, 3, 4, 5], holidays: [] })
  // From Monday to Friday
  const week = { startDate: '2024-01-08', endDate: '2024-01-13' }
  const thursday = '2024-01-11'

  test.each<[string, Partial<ITaskInput>, string, boolean]>([
    ['without the work of yesterday', { ...week, progress: 59 }, thursday, true],
    ['without the work of today', { ...week, progress: 60 }, thursday, false],
    ['on the first day', week, '2024-01-08', false],
    ['before the start', week, '2024-01-03', false],
    ['after the end', { ...week, progress: 99 }, '2024-01-13', true],
    ['marked as finished', { ...week, finished: true }, '2024-02-01', false],
    ['after a weekend', { startDate: '2024-01-12', endDate: '2024-01-17', progress: 33 }, '2024-01-15', false],
    ['on days off', { startDate: '2024-01-13', endDate: '2024-01-15' }, '2024-01-14', false],
  ])('should check a task %s', (_, input, today, expected) => {
    const task = new TaskStore().add({ name: 'Task', ...input })
    assert.equal(isLate(task, calendar, new Date(today)), expected)
  })
})
