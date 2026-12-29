import type { ITimelineConfig, TimeScaleUnit } from '@arktikum/gantt-core'

import { EmptyPlaceholder, Select, ThemeIcon } from '@arktikum/components-react'
import {
  Body,
  Favicon,
  FloatingToolbar,
  FloatingToolbarDivider,
  FloatingToolbarField,
  FloatingToolbarFieldValue,
  FloatingToolbarIconGroup,
  FloatingToolbarSection,
  Header,
  Layout,
} from '@arktikum/components-site'
import { createGantt, TaskStore } from '@arktikum/gantt-core'
import { Gantt } from '@arktikum/gantt-react'
import { type ChangeEvent, useCallback, useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/Button/index.ts'
import { useHistory } from '@/hooks/useHistory.ts'
import { useHistoryHotkeys } from '@/hooks/useHistoryHotkeys.ts'

import { CATEGORIES, generateMockData } from './data/mockData.ts'

import '@arktikum/components-react/styles.css'
import '@arktikum/components-site/styles.css'
import '@arktikum/gantt-react/styles.css'

const SAMPLE_SIZES = [10, 100, 1_000, 10_000, 100_000, 1_000_000] as const
const TIME_UNITS: TimeScaleUnit[] = ['hour', 'day', 'week', 'month', 'quarter', 'year']

export function App() {
  const [sampleSize, setSampleSize] = useState(100)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [criticalPathEnabled, setCriticalPathEnabled] = useState(true)
  const [snapTo, setSnapTo] = useState<ITimelineConfig['snapTo']>()

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const { tasks, dependencies } = useMemo(() => generateMockData(sampleSize), [sampleSize])

  const { gantt, taskStore } = useMemo(() => {
    const startDate = new Date('2024-01-01')

    let latestDate = startDate.getTime()
    for (const task of tasks) {
      const end = task.endDate ?? task.startDate
      if (end) {
        latestDate = Math.max(latestDate, new Date(end).getTime())
      }
    }
    const endDate = new Date(latestDate)
    endDate.setUTCDate(endDate.getUTCDate() + 14)

    const taskStore = new TaskStore()
    const gantt = createGantt({
      taskStore,
      timeline: {
        startDate,
        endDate,
        unit: 'day',
        pixelsPerUnit: 30,
      },
      virtualization: {
        rowHeight: 36,
        overscan: 5,
        headerHeight: 48,
      },
      criticalPath: {
        enabled: true,
        slackThreshold: 0,
      },
    })

    gantt.addTasks(tasks)
    gantt.addDependencies(dependencies)

    return { gantt, taskStore }
  }, [tasks, dependencies])

  const { undo, redo, reset: resetHistory } = useHistory(gantt)
  useHistoryHotkeys({ undo, redo })

  useEffect(() => {
    gantt.setCriticalPathEnabled(criticalPathEnabled)
  }, [gantt, criticalPathEnabled])

  useEffect(() => {
    gantt.setTimelineConfig({ snapTo })
  }, [gantt, snapTo])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  const handleSnapToChange = useCallback((e: ChangeEvent<HTMLSelectElement>) => {
    setSnapTo((e.target.value || undefined) as ITimelineConfig['snapTo'])
  }, [])

  const handleSampleSizeChange = useCallback((e: ChangeEvent<HTMLSelectElement>) => {
    setSampleSize(Number(e.target.value))
  }, [])

  const handleRemoveAll = useCallback(() => {
    gantt.clear()
    // clear() emits no removal events, so the recorded actions no longer match the chart
    resetHistory()
  }, [gantt, resetHistory])

  const handleZoomIn = useCallback(() => {
    const config = gantt.getTimelineConfig()
    gantt.setZoom(Math.min(config.pixelsPerUnit * 1.5, 200))
  }, [gantt])

  const handleZoomOut = useCallback(() => {
    const config = gantt.getTimelineConfig()
    gantt.setZoom(Math.max(config.pixelsPerUnit / 1.5, 5))
  }, [gantt])

  const handleUnitChange = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) => {
      gantt.setTimeScaleUnit(e.target.value as TimeScaleUnit)
    },
    [gantt]
  )

  return (
    <Layout>
      <Favicon />
      <Header
        title="Arktikum Gantt"
        githubLink="https://github.com/arktikum/gantt"
      />

      <Body>
        <Gantt
          controller={gantt}
          taskStore={taskStore}
        >
          <Gantt.Container>
            <Gantt.TaskList
              categories={CATEGORIES}
              emptyPlaceholder={<EmptyPlaceholder title="No tasks" />}
            />
            <Gantt.Chart>
              <Gantt.TimelineHeader />
              <Gantt.ScrollContainer>
                <Gantt.Grid />
                <Gantt.TaskBars />
                <Gantt.Dependencies />
              </Gantt.ScrollContainer>
            </Gantt.Chart>
          </Gantt.Container>
        </Gantt>

        <FloatingToolbar>
          <FloatingToolbarSection>
            <FloatingToolbarField label="Sample:">
              <Select
                value={sampleSize}
                onChange={handleSampleSizeChange}
                title="Sample size"
              >
                {SAMPLE_SIZES.map((size) => (
                  <option
                    key={size}
                    value={size}
                  >
                    {size.toLocaleString()}
                  </option>
                ))}
              </Select>
            </FloatingToolbarField>

            <FloatingToolbarField label="Tasks:">
              <FloatingToolbarFieldValue>{gantt.taskCount.toLocaleString()}</FloatingToolbarFieldValue>
            </FloatingToolbarField>

            <FloatingToolbarField label="Deps:">
              <FloatingToolbarFieldValue>{gantt.dependencyCount.toLocaleString()}</FloatingToolbarFieldValue>
            </FloatingToolbarField>

            <FloatingToolbarField label="Theme:">
              <Button
                variant="icon"
                onClick={toggleTheme}
                title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
              >
                <ThemeIcon variant={theme === 'light' ? 'moon' : 'sun'} />
              </Button>
            </FloatingToolbarField>
          </FloatingToolbarSection>

          <FloatingToolbarDivider />

          <FloatingToolbarSection>
            <FloatingToolbarField label="History:">
              <FloatingToolbarIconGroup>
                <Button
                  variant="icon"
                  onClick={undo}
                  title="Undo (Ctrl/Cmd+Z)"
                >
                  ↶
                </Button>
                <Button
                  variant="icon"
                  onClick={redo}
                  title="Redo (Ctrl/Cmd+Shift+Z)"
                >
                  ↷
                </Button>
              </FloatingToolbarIconGroup>
            </FloatingToolbarField>

            <FloatingToolbarField label="Zoom:">
              <FloatingToolbarIconGroup>
                <Button
                  variant="icon"
                  onClick={handleZoomOut}
                  title="Zoom out"
                >
                  −
                </Button>
                <Button
                  variant="icon"
                  onClick={handleZoomIn}
                  title="Zoom in"
                >
                  +
                </Button>
              </FloatingToolbarIconGroup>
            </FloatingToolbarField>

            <FloatingToolbarField label="Scale:">
              <Select
                value={gantt.getTimelineConfig().unit}
                onChange={handleUnitChange}
                title="Time scale"
              >
                {TIME_UNITS.map((unit) => (
                  <option
                    key={unit}
                    value={unit}
                  >
                    {unit.charAt(0).toUpperCase() + unit.slice(1)}
                  </option>
                ))}
              </Select>
            </FloatingToolbarField>

            <FloatingToolbarField label="Snap:">
              <Select
                value={snapTo ?? ''}
                onChange={handleSnapToChange}
                title="Snap dragged tasks to"
              >
                <option value="">Off</option>
                <option value="hour">Hour</option>
                <option value="day">Day</option>
              </Select>
            </FloatingToolbarField>
          </FloatingToolbarSection>

          <FloatingToolbarDivider />

          <FloatingToolbarSection>
            <Button onClick={() => gantt.expandAll()}>Expand all</Button>
            <Button onClick={() => gantt.collapseAll()}>Collapse all</Button>
            <Button onClick={handleRemoveAll}>Remove all</Button>
            <Button onClick={() => gantt.scrollToToday()}>Today</Button>
            <Button onClick={() => setCriticalPathEnabled((prev) => !prev)}>
              {criticalPathEnabled ? 'Hide critical path' : 'Show critical path'}
            </Button>
          </FloatingToolbarSection>
        </FloatingToolbar>
      </Body>
    </Layout>
  )
}
