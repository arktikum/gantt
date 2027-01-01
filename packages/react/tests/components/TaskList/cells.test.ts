import type { ITaskProperty } from '@arktikum/gantt-core'

import { TaskStore } from '@arktikum/gantt-core'
import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import { getCell } from '@/components/TaskList/cells.ts'
import { getAllPropertyValues } from '@/hooks/usePropertyValues.ts'

describe('getCell', () => {
  const properties: ITaskProperty[] = [{ id: 'cost', name: 'Cost', type: 'number', currency: 'USD', summary: 'sum' }]

  const getOverBudget = (cost?: number, baselineCost?: number) => {
    const taskStore = new TaskStore()
    const baselineStore = new TaskStore()
    const task = taskStore.add({ id: 'a', name: 'A', properties: { cost } })
    baselineStore.add({ id: 'a', name: 'A', properties: { cost: baselineCost } })

    const { text, isLate } = getCell('overBudget:cost', {
      task,
      dates: taskStore.getTaskDates('a')!,
      duration: 1,
      predecessors: '',
      dateFormat: 'short',
      properties,
      propertyValues: getAllPropertyValues(taskStore, properties),
      baselinePropertyValues: getAllPropertyValues(baselineStore, properties),
    })
    // The position of the currency depends on the language
    return [text?.replace(/[^-+\d]/g, ''), isLate]
  }

  test('should compare a cost with the baseline', () => {
    assert.deepEqual(getOverBudget(35, 30), ['+5', true])
    assert.deepEqual(getOverBudget(30, 35), ['-5', false])
    assert.deepEqual(getOverBudget(5, undefined), ['+5', true])
    assert.deepEqual(getOverBudget(undefined, undefined), [undefined, undefined])
  })

  test('should ignore rounding errors of sums', () => {
    assert.deepEqual(getOverBudget(0.1 + 0.2, 0.3), ['0', false])
  })
})
