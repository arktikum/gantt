import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import { routeDependency } from '@/layout/routeDependency.ts'

const ROW_HEIGHT = 36

describe('routeDependency()', () => {
  test('should turn halfway when the successor starts after a gap', () => {
    assert.deepEqual(routeDependency('FS', { x: 100, y: 18 }, { x: 200, y: 54 }, ROW_HEIGHT), [
      { x: 100, y: 18 },
      { x: 150, y: 18 },
      { x: 150, y: 54 },
      { x: 200, y: 54 },
    ])
  })

  test('should draw a straight line within the same row', () => {
    assert.deepEqual(routeDependency('FS', { x: 100, y: 18 }, { x: 200, y: 18 }, ROW_HEIGHT), [
      { x: 100, y: 18 },
      { x: 200, y: 18 },
    ])
  })

  test('should leave and enter on the sides given by the type', () => {
    const start = { x: 100, y: 18 }
    const end = { x: 200, y: 90 }
    const expected = { FS: [1, -1], SS: [-1, -1], FF: [1, 1], SF: [-1, 1] } as const

    for (const type of ['FS', 'SS', 'FF', 'SF'] as const) {
      const points = routeDependency(type, start, end, ROW_HEIGHT)
      const sides = [Math.sign(points[1]!.x - start.x), Math.sign(points.at(-2)!.x - end.x)]

      assert.deepEqual(points[0], start)
      assert.deepEqual(points.at(-1), end)
      assert.deepEqual(sides, expected[type], type)
    }
  })
})
