import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, test, vi } from 'vitest'

import type { TimeScaleUnit } from '@/types'

import { TimelineCalculator } from '@/calculations'

describe('TimelineCalculator', () => {
  let calculator: TimelineCalculator

  beforeEach(() => {
    calculator = new TimelineCalculator({
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-03-31'),
      unit: 'day',
      pixelsPerUnit: 40,
      workingDays: [1, 2, 3, 4, 5], // Mon-Fri
      holidays: [new Date('2024-01-15')], // MLK Day
    })
  })

  describe('dateToPixel()', () => {
    test('should convert start date to 0', () => {
      const pixel = calculator.dateToPixel(new Date('2024-01-01'))
      assert.equal(pixel, 0)
    })

    test('should convert dates to pixels based on pixelsPerUnit', () => {
      // 10 days at 40px/day = 400px
      const pixel = calculator.dateToPixel(new Date('2024-01-11'))
      assert.equal(pixel, 400)
    })

    test('should handle dates before start', () => {
      const pixel = calculator.dateToPixel(new Date('2023-12-31'))
      assert.ok(pixel < 0)
    })
  })

  describe('pixelToDate()', () => {
    test('should convert 0 pixels to start date', () => {
      const date = calculator.pixelToDate(0)
      assert.deepEqual(date, new Date('2024-01-01'))
    })

    test('should convert pixels back to date', () => {
      // 400px at 40px/day = 10 days
      const date = calculator.pixelToDate(400)
      assert.deepEqual(date, new Date('2024-01-11'))
    })

    test('should handle fractional units', () => {
      // 20px at 40px/day = 0.5 days = 12 hours
      const date = calculator.pixelToDate(20)
      assert.deepEqual(date, new Date('2024-01-01T12:00:00.000Z'))
    })

    test('should convert pixels before the start date', () => {
      assert.deepEqual(calculator.pixelToDate(-10), new Date('2023-12-31T18:00:00.000Z'))
    })

    test('should roundtrip with dateToPixel', () => {
      const original = new Date('2024-02-15T08:30:00.000Z')
      const pixel = calculator.dateToPixel(original)
      const result = calculator.pixelToDate(pixel)
      // Allow up to 1 pixel worth of time (dateToPixel floors intermediate pixels)
      // At 40px/day, 1 pixel = 86400000ms / 40 = 2160000ms (~36 min)
      const msPerPixel = (24 * 60 * 60 * 1000) / calculator.config.pixelsPerUnit
      assert.ok(Math.abs(result.getTime() - original.getTime()) < msPerPixel)
    })
  })

  describe('snapDate()', () => {
    const DATE = new Date('2024-01-13T17:40:00Z')

    test('should keep the date when snapTo is not set', () => {
      assert.deepEqual(calculator.snapDate(DATE), DATE)
    })

    test.each<TimeScaleUnit>(['hour', 'day', 'week', 'month', 'quarter', 'year'])(
      'should snap to the nearest hour or day in the %s scale',
      (unit) => {
        calculator.updateConfig({ unit, snapTo: 'hour' })
        assert.deepEqual(calculator.snapDate(DATE), new Date('2024-01-13T18:00:00Z'))

        calculator.updateConfig({ snapTo: 'day' })
        assert.deepEqual(calculator.snapDate(DATE), new Date('2024-01-14'))
      }
    )

    test('should snap in the given direction', () => {
      calculator.updateConfig({ snapTo: 'day' })
      assert.deepEqual(calculator.snapDate(DATE, Math.floor), new Date('2024-01-13'))
      assert.deepEqual(calculator.snapDate(DATE, Math.ceil), new Date('2024-01-14'))
    })
  })

  describe('getColumnDate()', () => {
    test.each<[TimeScaleUnit, string, string, string]>([
      ['day', '2024-07-31', '2024-08-01', '2024-08-02'],
      ['week', '2024-07-29', '2024-08-05', '2024-08-12'],
      ['month', '2024-07-01', '2024-08-01', '2024-09-01'],
      ['quarter', '2024-07-01', '2024-10-01', '2025-01-01'],
      ['year', '2024-01-01', '2025-01-01', '2026-01-01'],
    ])('should start %s columns on %s, %s and %s for a timeline from July 31', (unit, ...columnDates) => {
      calculator.updateConfig({ startDate: new Date('2024-07-31'), unit })
      columnDates.forEach((columnDate, index) => {
        const date = new Date(columnDate)
        assert.deepEqual(calculator.getColumnDate(index), date)
        assert.equal(calculator.dateToPixel(date), index * 40)
        assert.deepEqual(calculator.pixelToDate(index * 40), date)
      })
    })
  })

  test.each<[TimeScaleUnit, string]>([
    ['hour', '2024-07-31T19:00:00Z'],
    ['day', '2024-07-31'],
  ])('should start %s columns at %s for a timeline from 19:40', (unit, columnDate) => {
    calculator.updateConfig({ startDate: new Date('2024-07-31T19:40:00Z'), unit })
    assert.deepEqual(calculator.getColumnDate(0), new Date(columnDate))
    assert.equal(calculator.dateToPixel(new Date(columnDate)), 0)
  })

  describe('getTotalWidth()', () => {
    test('should return total width based on date range', () => {
      const width = calculator.getTotalWidth()
      // Jan 1 to Mar 31 = 90 days at 40px/day = 3600px
      assert.equal(width, 90 * 40)
    })
  })

  describe('getUnitCountBetween()', () => {
    test('should return exact count for whole units', () => {
      const count = calculator.getUnitCountBetween(
        new Date('2024-01-01'),
        new Date('2024-01-11')
      )
      assert.equal(count, 10)
    })

    test('should floor partial units', () => {
      // 1.5 days should return 1 (complete units only)
      const start = new Date('2024-01-01T00:00:00')
      const end = new Date('2024-01-02T12:00:00')
      const count = calculator.getUnitCountBetween(start, end)
      assert.equal(count, 1)
    })

    test('should return 0 for same date', () => {
      const date = new Date('2024-01-15')
      const count = calculator.getUnitCountBetween(date, date)
      assert.equal(count, 0)
    })

    test('should work with hour unit', () => {
      const hourCalculator = new TimelineCalculator({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-02'),
        unit: 'hour',
        pixelsPerUnit: 20,
      })
      const count = hourCalculator.getUnitCountBetween(
        new Date('2024-01-01T00:00:00'),
        new Date('2024-01-01T05:00:00')
      )
      assert.equal(count, 5)
    })

    test('should work with week unit', () => {
      const weekCalculator = new TimelineCalculator({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-03-31'),
        unit: 'week',
        pixelsPerUnit: 100,
      })
      const count = weekCalculator.getUnitCountBetween(
        new Date('2024-01-01'),
        new Date('2024-01-22')
      )
      assert.equal(count, 3)
    })

    test('should work with month unit using calendar months', () => {
      const monthCalculator = new TimelineCalculator({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        unit: 'month',
        pixelsPerUnit: 100,
      })
      // Jan to Mar = 2 complete months between them
      const count = monthCalculator.getUnitCountBetween(
        new Date('2024-01-15'),
        new Date('2024-03-10')
      )
      assert.equal(count, 2)
    })

    test('should work with month unit across years', () => {
      const monthCalculator = new TimelineCalculator({
        startDate: new Date('2023-01-01'),
        endDate: new Date('2024-12-31'),
        unit: 'month',
        pixelsPerUnit: 100,
      })
      // Nov 2023 to Feb 2024 = 3 complete months
      const count = monthCalculator.getUnitCountBetween(
        new Date('2023-11-01'),
        new Date('2024-02-01')
      )
      assert.equal(count, 3)
    })

    test('should work with quarter unit', () => {
      const quarterCalculator = new TimelineCalculator({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        unit: 'quarter',
        pixelsPerUnit: 200,
      })
      // Q1 to Q3 = 2 complete quarters between them
      const count = quarterCalculator.getUnitCountBetween(
        new Date('2024-01-15'),
        new Date('2024-09-15')
      )
      assert.equal(count, 2)
    })

    test('should return 0 for dates within same quarter', () => {
      const quarterCalculator = new TimelineCalculator({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        unit: 'quarter',
        pixelsPerUnit: 200,
      })
      // Jan to Mar are all in Q1 = 0 complete quarters between them
      const count = quarterCalculator.getUnitCountBetween(
        new Date('2024-01-15'),
        new Date('2024-03-15')
      )
      assert.equal(count, 0)
    })

    test('should work with year unit', () => {
      const yearCalculator = new TimelineCalculator({
        startDate: new Date('2020-01-01'),
        endDate: new Date('2030-12-31'),
        unit: 'year',
        pixelsPerUnit: 300,
      })
      // 2022 to 2024 = 2 complete years between them
      const count = yearCalculator.getUnitCountBetween(
        new Date('2022-06-15'),
        new Date('2024-03-10')
      )
      assert.equal(count, 2)
    })
  })

  describe('isWorkingDay()', () => {
    test('should return true for weekday', () => {
      // 2024-01-08 is Monday
      assert.equal(calculator.isWorkingDay(new Date('2024-01-08')), true)
    })

    test('should return false for weekend', () => {
      // 2024-01-06 is Saturday
      assert.equal(calculator.isWorkingDay(new Date('2024-01-06')), false)
    })

    test('should return false for holiday', () => {
      // 2024-01-15 is a holiday
      assert.equal(calculator.isWorkingDay(new Date('2024-01-15')), false)
    })
  })

  describe('isWeekend()', () => {
    test('should return true for Saturday', () => {
      assert.equal(calculator.isWeekend(new Date('2024-01-06')), true)
    })

    test('should return true for Sunday', () => {
      assert.equal(calculator.isWeekend(new Date('2024-01-07')), true)
    })

    test('should return false for weekday', () => {
      assert.equal(calculator.isWeekend(new Date('2024-01-08')), false)
    })
  })

  describe('isHoliday()', () => {
    test('should return true for holiday', () => {
      assert.equal(calculator.isHoliday(new Date('2024-01-15')), true)
    })

    test('should return false for non-holiday', () => {
      assert.equal(calculator.isHoliday(new Date('2024-01-16')), false)
    })
  })

  test('should treat only weekdays that are not working as a weekend', () => {
    const timeline = new TimelineCalculator({ workingDays: [0, 1, 2, 3, 4] })
    assert.equal(timeline.isWeekend(new Date('2024-01-05')), true)
    assert.equal(timeline.isWeekend(new Date('2024-01-07')), false)
  })

  describe('isWeekendColumn() and isHolidayColumn()', () => {
    const SUNDAY = new Date('2024-09-01')

    test.each<[TimeScaleUnit, boolean]>([
      ['hour', true],
      ['day', true],
      ['week', false],
      ['month', false],
      ['quarter', false],
      ['year', false],
    ])('should mark a %s column starting on a Sunday holiday: %s', (unit, expected) => {
      const timeline = new TimelineCalculator({ unit, holidays: [SUNDAY] })
      assert.equal(timeline.isWeekendColumn(SUNDAY), expected)
      assert.equal(timeline.isHolidayColumn(SUNDAY), expected)
    })
  })

  describe('addUnit()', () => {
    test('should add days', () => {
      const result = calculator.addUnit(new Date('2024-01-01'), 'day', 5)
      assert.deepEqual(result, new Date('2024-01-06'))
    })

    test('should add weeks', () => {
      const result = calculator.addUnit(new Date('2024-01-01'), 'week', 2)
      assert.deepEqual(result, new Date('2024-01-15'))
    })

    test('should add months', () => {
      const result = calculator.addUnit(new Date('2024-01-15'), 'month', 1)
      assert.deepEqual(result, new Date('2024-02-15'))
    })
  })

  describe('formatDate()', () => {
    test('should format day', () => {
      const label = calculator.formatDate(new Date('2024-01-15'), 'day')
      assert.ok(label.includes('15'))
    })

    test('should format week', () => {
      const label = calculator.formatDate(new Date('2024-01-15'), 'week')
      assert.ok(label.startsWith('W'))
    })

    test('should format month', () => {
      const label = calculator.formatDate(new Date('2024-01-15'), 'month')
      assert.ok(label.toLowerCase().includes('jan'))
    })
  })

  describe.each(['America/New_York', 'Europe/Berlin'])('in the %s time zone', (timeZone) => {
    beforeEach(() => {
      vi.stubEnv('TZ', timeZone)
    })

    afterEach(() => {
      vi.unstubAllEnvs()
    })

    test('should treat Monday as a working day', () => {
      const monday = new Date('2027-02-15')
      assert.equal(calculator.isWorkingDay(monday), true)
      assert.equal(calculator.isWeekend(monday), false)
    })

    test('should format the first moment of a year', () => {
      const date = new Date('2027-01-01')
      assert.equal(calculator.formatDate(date, 'day'), '1')
      assert.equal(calculator.formatDate(date, 'week'), 'W53')
      assert.equal(calculator.formatDate(date, 'quarter'), 'Q1')
      assert.equal(calculator.formatDate(date, 'year'), '2027')
    })

    test('should start every month column on the first day of the month', () => {
      calculator.updateConfig({ unit: 'month' })
      for (let month = 0; month < 12; month++) {
        const firstDay = new Date(Date.UTC(2024, month, 1))
        assert.deepEqual(calculator.addUnit(calculator.config.startDate, 'month', month), firstDay)
        assert.equal(calculator.dateToPixel(firstDay), month * 40)
      }
    })

    test('should keep days aligned after a daylight saving time change', () => {
      const date = new Date('2024-07-19')
      assert.equal(calculator.dateToPixel(date), 200 * 40)
      assert.deepEqual(calculator.pixelToDate(200 * 40), date)
    })
  })

  describe('updateConfig()', () => {
    test('should update configuration', () => {
      calculator.updateConfig({ pixelsPerUnit: 60 })
      assert.equal(calculator.config.pixelsPerUnit, 60)
    })

    test('should preserve other config values', () => {
      calculator.updateConfig({ pixelsPerUnit: 60 })
      assert.equal(calculator.config.unit, 'day')
    })
  })
})
