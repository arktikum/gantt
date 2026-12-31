import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import { getShortcut, getShortcutLabel } from '@/commands/shortcuts.ts'

describe('shortcuts', () => {
  const noModifiers = { ctrlKey: false, metaKey: false, altKey: false, shiftKey: false }

  test('should include the modifiers of a key press', () => {
    assert.equal(getShortcut({ ...noModifiers, key: 'Delete' }), 'Delete')
    assert.equal(
      getShortcut({ ...noModifiers, altKey: true, shiftKey: true, key: 'ArrowRight' }),
      'Alt+Shift+ArrowRight'
    )
  })

  test('should have a label for the platform', () => {
    assert.equal(getShortcutLabel('Alt+Shift+ArrowRight', true), '⌥⇧→')
    assert.equal(getShortcutLabel('Alt+Shift+ArrowRight', false), 'Alt+Shift+→')
  })
})
