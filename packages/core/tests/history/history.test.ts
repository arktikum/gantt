import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'vitest'

import { createHistory, IHistoryAction, IWritableHistory } from '@/history'

describe('createHistory()', () => {
  let history: IWritableHistory
  let log: string[]

  const action = (name: string, merge?: IHistoryAction['merge']): IHistoryAction => ({
    kind: 'test',
    undo: () => log.push(`undo ${name}`),
    redo: () => log.push(`redo ${name}`),
    merge,
  })

  beforeEach(() => {
    history = createHistory()
    log = []
  })

  test('should undo in reverse order and redo in original order', () => {
    history.push(action('a'))
    history.push(action('b'))

    assert.deepEqual([history.back(), history.back(), history.back()], [true, true, false])
    assert.deepEqual([history.forward(), history.forward(), history.forward()], [true, true, false])
    assert.deepEqual(log, ['undo b', 'undo a', 'redo a', 'redo b'])
  })

  test('should replace the last action with the merged one and drop undone actions', () => {
    history.push(action('a', () => action('merged')))
    history.push(action('b'))
    history.push(action('c'))
    history.back()
    history.push(action('d'))

    assert.equal(history.forward(), false)
    history.back()
    history.back()
    assert.equal(history.back(), false)
    assert.deepEqual(log, ['undo c', 'undo d', 'undo merged'])
  })

  test('should ignore actions pushed while undoing', () => {
    history.push({ kind: 'test', undo: () => history.push(action('nested')), redo: () => {} })

    assert.equal(history.back(), true)
    assert.equal(history.back(), false)
    assert.equal(history.forward(), true)
  })
})
