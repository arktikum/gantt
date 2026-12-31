import assert from 'node:assert/strict'
import { describe, test, beforeEach } from 'vitest'

import type { IViewport } from '@/types'

import { TimelineCalculator } from '@/calculations'
import { VirtualizationController } from '@/layout'
import { TaskStore } from '@/core'

describe('VirtualizationController', () => {
  let controller: VirtualizationController
  let timeline: TimelineCalculator
  let taskStore: TaskStore

  beforeEach(() => {
    timeline = new TimelineCalculator({
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-03-31'),
      unit: 'day',
      pixelsPerUnit: 40,
    })

    taskStore = new TaskStore()

    controller = new VirtualizationController(
      {
        rowHeight: 36,
        overscan: 2,
        headerHeight: 60,
      },
      timeline,
      taskStore
    )
  })

  describe('compute()', () => {
    test('should fill the viewport when the timeline is shorter', () => {
      timeline.updateConfig({ endDate: new Date('2024-01-05') })
      const { totalWidth, visibleColumns } = controller.compute({ x: 0, y: 0, width: 1010, height: 400 })

      assert.equal(totalWidth, 1010)
      assert.equal(visibleColumns.length, 26)
    })

    test('should compute a finite number of columns for zero zoom', () => {
      timeline.updateConfig({ pixelsPerUnit: 0 })
      const { visibleColumns } = controller.compute({ x: 100, y: 0, width: 800, height: 400 })
      assert.ok(visibleColumns.length <= 91)
    })

    test('should not mark month columns starting on a weekend', () => {
      timeline.updateConfig({
        startDate: new Date('2024-09-01'),
        endDate: new Date('2025-09-01'),
        unit: 'month',
        holidays: [new Date('2024-09-01')],
      })
      const { visibleColumns } = new VirtualizationController(
        { rowHeight: 36, overscan: 2, headerHeight: 60 },
        timeline,
        taskStore
      ).compute({ x: 0, y: 0, width: 800, height: 400 })

      assert.ok(visibleColumns.length > 0)
      assert.ok(visibleColumns.every((column) => !column.isWeekend && !column.isHoliday))
    })

    test('should compute visible rows', () => {
      const viewport: IViewport = { x: 0, y: 0, width: 800, height: 400 }
      taskStore.addMany([
        'task1',
        'task2',
        'task3',
        'task4',
        'task5',
        'task6',
        'task7',
        'task8',
        'task9',
        'task10',
        'task11',
        'task12',
        'task13',
        'task14',
        'task15',
      ].map(it => { return { name: it }}))

      const result = controller.compute(viewport)

      // 400px / 36px = ~11 visible rows + 2 overscan on each side
      assert.ok(result.visibleRows.length > 0)
      assert.ok(result.visibleRows.length <= 15) // Can't exceed total
    })

    test('should compute visible columns', () => {
      const viewport: IViewport = { x: 0, y: 0, width: 800, height: 400 }
      const result = controller.compute(viewport)

      assert.ok(result.visibleColumns.length > 0)
      // 800px / 40px per day = 20 columns + overscan
    })

    test('should not render more columns when the timeline exceeds the max scroll size', () => {
      timeline = new TimelineCalculator({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2224-01-01'),
        unit: 'hour',
        pixelsPerUnit: 60,
      })
      controller = new VirtualizationController({ rowHeight: 36, overscan: 2, headerHeight: 60 }, timeline, taskStore)

      const result = controller.compute({ x: 1000, y: 0, width: 600, height: 400 })

      assert.ok(result.scaleX > 1)
      assert.equal(result.scrollX, 1000 * result.scaleX)
      assert.ok(result.visibleColumns.length <= 10 + 2 * 2 + 2)
    })

    test('should include row indices in visible rows', () => {
      const viewport: IViewport = { x: 0, y: 72, width: 800, height: 200 } // Scrolled 2 rows
      taskStore.addMany([
        'task1',
        'task2',
        'task3',
        'task4',
        'task5',
        'task6',
        'task7',
        'task8',
      ].map(it => { return { name: it }}))

      const result = controller.compute(viewport)

      // Should include rows around the scroll position
      const indices = result.visibleRows.map((r) => r.index)
      assert.ok(indices.includes(2) || indices.includes(3))
    })

    test('should calculate total dimensions', () => {
      const viewport: IViewport = { x: 0, y: 0, width: 800, height: 400 }
      taskStore.addMany([
        'task1',
        'task2',
        'task3',
      ].map(it => { return { name: it }}))

      const result = controller.compute(viewport)

      assert.equal(result.totalHeight, 3 * 36) // 3 rows * 36px
      assert.equal(result.scrollX, viewport.x)
      assert.equal(result.scrollY, viewport.y)
      assert.equal(result.totalWidth, timeline.getTotalWidth())
    })
  })

  describe('scrollToTask()', () => {
    test('should scroll to bring task into view vertically', () => {
      const viewport: IViewport = { x: 0, y: 0, width: 800, height: 200 }

      const newViewport = controller.scrollToTask(
        10,
        new Date('2024-01-15'),
        new Date('2024-01-20'),
        viewport
      )

      // Row 10 at 36px/row = 360px, should scroll down
      assert.ok(newViewport.y > 0)
    })

    test('should bring task above the covered bottom of the viewport', () => {
      const viewport: IViewport = { x: 0, y: 0, width: 800, height: 400, bottomInset: 200 }

      const newViewport = controller.scrollToTask(10, new Date('2024-01-15'), new Date('2024-01-20'), viewport)

      // The bottom of row 10 is at 11 * 36px = 396px
      assert.equal(newViewport.y, 196)
    })

    test('should scroll to bring task into view horizontally', () => {
      const viewport: IViewport = { x: 0, y: 0, width: 400, height: 400 }

      const newViewport = controller.scrollToTask(
        0,
        new Date('2024-02-15'),
        new Date('2024-02-20'),
        viewport
      )

      // Task starts at ~45 days = 1800px, should scroll right
      assert.ok(newViewport.x > 0)
    })
  })

  describe('scrollToDate()', () => {
    test('should center date in viewport', () => {
      const viewport: IViewport = { x: 0, y: 0, width: 800, height: 400 }

      const newViewport = controller.scrollToDate(new Date('2024-02-01'), viewport, 'center')

      // Feb 1 is 31 days in = 1240px, centered = 1240 - 400 = 840
      assert.ok(newViewport.x > 0)
    })

    test('should align date to start', () => {
      const viewport: IViewport = { x: 0, y: 0, width: 800, height: 400 }

      const newViewport = controller.scrollToDate(new Date('2024-02-01'), viewport, 'start')

      // Should align exactly to the date's pixel position
      const expectedX = timeline.dateToPixel(new Date('2024-02-01'))
      assert.equal(newViewport.x, expectedX)
    })
  })
})
