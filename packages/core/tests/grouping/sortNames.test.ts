import assert from 'node:assert/strict'
import { test } from 'vitest'

import { sortNames } from '@/grouping'

test('should put the names in the given order before the others', () => {
  assert.deepEqual(sortNames(['Floor 10', 'Roof', 'Floor 2', 'Basement'], ['Roof', 'Garage', 'Basement']), [
    'Roof',
    'Basement',
    'Floor 2',
    'Floor 10',
  ])
})
