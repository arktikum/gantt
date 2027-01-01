import type { ITaskProperty } from '@arktikum/gantt-core'

import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import { toDraft, toProperty } from '@/components/PropertiesDialog/propertyDraft.ts'

describe('toProperty', () => {
  test.each<ITaskProperty>([
    { id: 'a', name: 'Department', type: 'text' },
    { id: 'b', name: 'Hours', type: 'number' },
    { id: 'c', name: 'Cost', type: 'number', currency: 'EUR', summary: 'sum' },
  ])('should keep $name the same when nothing was edited', (property) => {
    assert.deepEqual(toProperty(property.id, toDraft(property)), property)
  })

  test('should drop the options of another type', () => {
    const draft = { name: ' Floor ', kind: 'text', currency: 'EUR', hasSum: true } as const
    assert.deepEqual(toProperty('a', draft), { id: 'a', name: 'Floor', type: 'text' })
  })
})
