import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import type { ITaskInput } from '@/types'

import { TaskStore } from '@/core'
import { missesDeadline } from '@/core/deadline'

describe('missesDeadline', () => {
  test.each<[string, Partial<ITaskInput>, boolean]>([
    ['a task until the end of the day', { startDate: '2024-02-28', endDate: '2024-03-02' }, false],
    ['a task until the next day', { startDate: '2024-02-28', endDate: '2024-03-02T09:00Z' }, true],
    ['a milestone on the day', { type: 'milestone', startDate: '2024-03-01' }, false],
    ['a milestone on the next day', { type: 'milestone', startDate: '2024-03-02' }, true],
  ])('should check %s', (_, input, expected) => {
    const store = new TaskStore()
    // The end of March 1
    const task = store.add({ id: 'a', name: 'A', deadline: '2024-03-02', ...input })
    assert.equal(missesDeadline(task, store.getTaskDates('a')!), expected)
  })
})
