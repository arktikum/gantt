import type { ITaskProperty } from '@arktikum/gantt-core'

import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import { NEW_PROPERTY, toDraft, toProperty } from '@/components/PropertiesDialog/propertyDraft.ts'

describe('toProperty', () => {
  test.each<ITaskProperty>([
    { id: 'a', name: 'Department', type: 'text' },
    { id: 'd', name: 'Trade', type: 'enum', options: ['Concrete', 'Electrical work'] },
    { id: 'b', name: 'Hours', type: 'number' },
    { id: 'c', name: 'Cost', type: 'number', currency: 'EUR', summary: 'sum' },
  ])('should keep $name the same when nothing was edited', (property) => {
    assert.deepEqual(toProperty(property.id, toDraft(property)), property)
  })

  test('should drop the options of another type', () => {
    const draft = { name: ' Floor ', kind: 'text', currency: 'EUR', hasSum: true, options: 'A' } as const
    assert.deepEqual(toProperty('a', draft), { id: 'a', name: 'Floor', type: 'text' })
  })

  test('should skip empty and repeated options', () => {
    const property = toProperty('a', {
      ...NEW_PROPERTY,
      name: 'Trade',
      kind: 'enum',
      options: 'Plumbing\n\n Concrete \nPlumbing',
    })
    assert.deepEqual(property, { id: 'a', name: 'Trade', type: 'enum', options: ['Plumbing', 'Concrete'] })
  })
})
