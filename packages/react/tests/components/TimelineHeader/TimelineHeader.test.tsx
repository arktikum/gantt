import type { TimeScaleUnit } from '@arktikum/gantt-core'

import { createGantt, TaskStore } from '@arktikum/gantt-core'
import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, test, vi } from 'vitest'

import { TimelineHeader } from '@/components/TimelineHeader/index.ts'
import { GanttProvider } from '@/context/index.ts'

describe('TimelineHeader', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'America/New_York')
    // React warns that useLayoutEffect does nothing during server rendering
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  test.each<[TimeScaleUnit, string]>([
    ['hour', 'Jan 1'],
    ['day', 'January 2024'],
    ['month', '2024'],
  ])('should start %s columns with the "%s" group in a time zone behind UTC', (unit, label) => {
    const taskStore = new TaskStore()
    const controller = createGantt({
      taskStore,
      timeline: { startDate: new Date('2024-01-01'), endDate: new Date('2024-12-31'), unit },
    })
    const html = renderToStaticMarkup(
      <GanttProvider
        controller={controller}
        taskStore={taskStore}
      >
        <TimelineHeader renderGroupCell={(group) => <b>{group.label}</b>} />
      </GanttProvider>
    )

    assert.equal(/<b>(.*?)<\/b>/.exec(html)?.[1], label)
  })
})
