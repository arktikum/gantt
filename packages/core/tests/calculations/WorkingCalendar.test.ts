import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import { WorkingCalendar } from '@/calculations'

/** Friday 5 January 2024 is followed by a weekend, and then by holidays on Monday and Tuesday in some tests */
const HOLIDAYS = [new Date('2024-01-08'), new Date('2024-01-09')]

describe('WorkingCalendar', () => {
  const createCalendar = (holidays: Date[] = []) => new WorkingCalendar({ workingDays: [1, 2, 3, 4, 5], holidays })
  const range = (startDate: string, endDate: string) => ({ startDate: new Date(startDate), endDate: new Date(endDate) })

  test.each([
    ['over a weekend', '2024-01-05', 3, '2024-01-10', []],
    ['until a weekend', '2024-01-04', 2, '2024-01-06', []],
    ['over a weekend with holidays', '2024-01-05', 2, '2024-01-11', HOLIDAYS],
    ['with a time', '2024-01-04T09:00Z', 1.25, '2024-01-05T15:00Z', []],
    ['with a time over a weekend', '2024-01-05T09:00Z', 1.25, '2024-01-08T15:00Z', []],
    ['on days off', '2024-01-06', 2, '2024-01-08', []],
    ['from a day off', '2024-01-06', 3, '2024-01-11', []],
    ['of a milestone', '2024-01-05', 0, '2024-01-05', []],
  ])('should count the duration %s', (_name, start, duration, end, holidays) => {
    const calendar = createCalendar(holidays)
    assert.deepEqual(calendar.getEndDate(new Date(start), duration), new Date(end))
    assert.equal(calendar.getDuration(range(start, end)), duration)
  })

  describe('with working hours', () => {
    const calendar = new WorkingCalendar({
      workingDays: [1, 2, 3, 4, 5],
      holidays: [],
      workingHours: [
        { from: '08:00', to: '12:00' },
        { from: '13:00', to: '17:00' },
      ],
    })

    test.each([
      ['of whole days', '2024-01-05', 2, '2024-01-09'],
      ['until a break', '2024-01-05', 0.5, '2024-01-05T12:00Z'],
      ['over a break', '2024-01-05T10:00Z', 0.5, '2024-01-05T15:00Z'],
      ['over a night and a weekend', '2024-01-05T15:00Z', 0.5, '2024-01-08T10:00Z'],
      ['until the end of a day', '2024-01-05T13:00Z', 0.5, '2024-01-06'],
      ['of a milestone at night', '2024-01-05T06:00Z', 0, '2024-01-05T06:00Z'],
    ])('should count the duration %s', (_name, start, duration, end) => {
      assert.deepEqual(calendar.getEndDate(new Date(start), duration), new Date(end))
      assert.equal(calendar.getDuration(range(start, end)), duration)
    })

    test('should have no time between the end of a day and the start of the next one', () => {
      const { startDate, endDate } = calendar.toWorkingTime(range('2024-01-05T17:00Z', '2024-01-08T08:00Z'))
      assert.deepEqual(startDate, endDate)
    })
  })

  test('should keep the working days of a moved range', () => {
    const calendar = createCalendar(HOLIDAYS)
    assert.deepEqual(
      calendar.moveTo(range('2024-01-02', '2024-01-05'), new Date('2024-01-05')),
      range('2024-01-05', '2024-01-12')
    )
    assert.deepEqual(
      calendar.moveTo(range('2024-01-05', '2024-01-12'), new Date('2024-01-02')),
      range('2024-01-02', '2024-01-05')
    )
  })

  test('should skip days off', () => {
    const calendar = createCalendar(HOLIDAYS)
    assert.deepEqual(calendar.skipDaysOff(new Date('2024-01-06T13:00Z')), new Date('2024-01-10'))
    assert.deepEqual(calendar.skipDaysOff(new Date('2024-01-09T13:00Z'), 'previous'), new Date('2024-01-05'))
    for (const to of ['next', 'previous'] as const) {
      assert.deepEqual(calendar.skipDaysOff(new Date('2024-01-05T13:00Z'), to), new Date('2024-01-05T13:00Z'))
    }
  })
})
