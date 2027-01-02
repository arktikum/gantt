import type { CriticalPathScope, ITaskInput, ITaskProperty, ITimelineConfig, TimeScaleUnit } from '@arktikum/gantt-core'
import { createGantt, TaskStore } from '@arktikum/gantt-core'

import { EmptyPlaceholder, IconButton, Select, SidebarIcon, ThemeIcon } from '@arktikum/components-react'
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
  type Theme,
  useBrowserTheme,
} from '@arktikum/components-site'
import {
  Gantt,
  type TaskFilter,
  type TaskGrouping,
  type TaskListColumn,
  type TaskListDateFormat,
  useGrouping,
} from '@arktikum/gantt-react'
import { parseProject } from '@arktikum/ms-project-file'
import { type ChangeEvent, useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'

import { Button } from '@/components/Button/index.ts'
import { ExportButton } from '@/components/ExportButton/index.ts'
import { ImportButton } from '@/components/ImportButton/index.ts'
import { PrintButton } from '@/components/PrintButton/index.ts'
import { type Baseline, useBaselines } from '@/hooks/useBaselines.ts'
import { useHistory } from '@/hooks/useHistory.ts'
import { useHistoryHotkeys } from '@/hooks/useHistoryHotkeys.ts'

import type { GanttData } from './data/mockData.ts'

import styles from './App.module.css'
import { CATEGORIES, generateMockData } from './data/mockData.ts'
import { toBaselines, toGanttData } from './data/msProject.ts'
import { PROPERTIES } from './data/properties.ts'
import { type ProjectCalendar, SAMPLE_CALENDAR, WorkingTime } from './data/workingTime.ts'

import '@arktikum/components-react/styles.css'
import '@arktikum/components-site/styles.css'
import '@arktikum/gantt-react/styles.css'

const SAMPLE_SIZES = [10, 100, 1_000, 10_000, 100_000, 1_000_000] as const
const TIME_UNITS: TimeScaleUnit[] = ['hour', 'day', 'week', 'month', 'quarter', 'year']
const DAYS_BEFORE_FIRST_TASK = 7
const DAYS_AFTER_LAST_TASK = 14

interface ImportedProject {
  fileName: string
  data: GanttData
  baselines: readonly Baseline[]
  calendar: ProjectCalendar
}

const NO_BASELINES: readonly Baseline[] = []

export function App() {
  const [sampleSize, setSampleSize] = useState(100)
  const [importedProject, setImportedProject] = useState<ImportedProject | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const browserTheme = useBrowserTheme()
  const [theme, setTheme] = useState<Theme>(browserTheme)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [properties, setProperties] = useState<readonly ITaskProperty[]>(PROPERTIES)
  const [columns, setColumns] = useState<TaskListColumn[]>(['start', 'end', 'baselineStart', 'baselineEnd'])
  const [filter, setFilter] = useState<TaskFilter>({})
  const [groupBy, setGroupBy] = useState<TaskGrouping | null>(null)
  const [dateFormat, setDateFormat] = useState<TaskListDateFormat>('short')
  const [sidebarWidth, setSidebarWidth] = useState<number>()
  const [criticalPathEnabled, setCriticalPathEnabled] = useState(true)
  const [criticalPathScope, setCriticalPathScope] = useState<CriticalPathScope>('project')
  const [autoScheduling, setAutoScheduling] = useState(false)
  const [snapTo, setSnapTo] = useState<ITimelineConfig['snapTo']>()

  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const { tasks, dependencies } = useMemo(
    () => importedProject?.data ?? generateMockData(sampleSize),
    [importedProject, sampleSize]
  )
  const importedBaselines = importedProject?.baselines ?? NO_BASELINES
  const projectCalendar = importedProject?.calendar ?? SAMPLE_CALENDAR

  const { gantt, taskStore } = useMemo(() => {
    const taskStore = new TaskStore()
    const gantt = createGantt({
      taskStore,
      timeline: {
        ...getTimelineRange([...tasks, ...importedBaselines.flatMap((it) => it.tasks)]),
        unit: 'day',
        pixelsPerUnit: 30,
        ...new WorkingTime(projectCalendar).getTimelineConfig(),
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
  }, [tasks, dependencies, importedBaselines, projectCalendar])

  const shown = useGrouping(gantt, taskStore, groupBy, { categories: CATEGORIES, properties })

  const { undo, redo, reset: resetHistory } = useHistory(gantt)
  useHistoryHotkeys({ undo, redo })

  const baselines = useBaselines(taskStore, importedBaselines)

  useEffect(() => {
    gantt.setCriticalPathEnabled(criticalPathEnabled)
  }, [gantt, criticalPathEnabled])

  useEffect(() => {
    gantt.setCriticalPathScope(criticalPathScope)
  }, [gantt, criticalPathScope])

  useEffect(() => {
    gantt.setTimelineConfig({ snapTo })
  }, [gantt, snapTo])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => !prev)
  }, [])

  const sidebarTitle = sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'
  const themeTitle = theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'

  const handleSnapToChange = useCallback((e: ChangeEvent<HTMLSelectElement>) => {
    setSnapTo((e.target.value || undefined) as ITimelineConfig['snapTo'])
  }, [])

  const handleSampleSizeChange = useCallback((e: ChangeEvent<HTMLSelectElement>) => {
    setSampleSize(Number(e.target.value))
    setFilter({})
    setGroupBy(null)
    setImportedProject(null)
    setImportError(null)
  }, [])

  const importFile = async (file: File) => {
    try {
      const project = parseProject(new Uint8Array(await file.arrayBuffer()))
      setImportedProject({
        fileName: file.name,
        data: toGanttData(project),
        baselines: toBaselines(project),
        calendar: project,
      })
      setFilter({})
      setGroupBy(null)
      setImportError(null)
    } catch (error) {
      setImportError(error instanceof Error ? error.message : String(error))
    }
  }

  const handleRemoveAll = useCallback(() => {
    gantt.clear()
    setFilter({})
    setGroupBy(null)
    // clear() emits no removal events, so the recorded actions no longer match the chart
    resetHistory()
  }, [gantt, resetHistory])

  const handleBaselineSave = () => {
    const name = window.prompt('Name of the baseline', `Baseline ${baselines.baselines.length + 1}`)?.trim()
    if (name) baselines.save(name)
  }

  const handleBaselineRemove = ({ id, name }: Baseline) => {
    if (window.confirm(`Delete the baseline "${name}"? This can't be undone.`)) baselines.remove(id)
  }

  const handleZoomIn = useCallback(() => {
    const config = shown.controller.getTimelineConfig()
    shown.controller.setZoom(Math.min(config.pixelsPerUnit * 1.5, 200))
  }, [shown.controller])

  const handleZoomOut = useCallback(() => {
    const config = shown.controller.getTimelineConfig()
    shown.controller.setZoom(Math.max(config.pixelsPerUnit / 1.5, 5))
  }, [shown.controller])

  const handleUnitChange = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) => {
      shown.controller.setTimeScaleUnit(e.target.value as TimeScaleUnit)
    },
    [shown.controller]
  )

  const fileName = importedProject?.fileName.replace(/\.\w+$/, '') ?? 'Gantt'
  const chartLayers = (
    <>
      <Gantt.Grid />
      {baselines.shownStore && <Gantt.Baseline taskStore={baselines.shownStore} />}
      <Gantt.TaskBars />
      <Gantt.Deadlines />
      <Gantt.Dependencies />
    </>
  )

  return (
    <Layout>
      <Favicon />
      <Header
        className={styles.header}
        title="Arktikum Gantt"
        githubLink="https://github.com/arktikum/gantt"
        toolbar={
          <>
            <IconButton
              onClick={toggleSidebar}
              title={sidebarTitle}
              aria-label={sidebarTitle}
              aria-expanded={sidebarOpen}
            >
              <SidebarIcon open={sidebarOpen} />
            </IconButton>
            <div className={styles.actions}>
              {importError !== null && <span role="alert">{importError}</span>}
              <ImportButton onFileSelect={(file) => void importFile(file)} />
              <ExportButton
                controller={gantt}
                taskStore={taskStore}
                baselineStores={baselines.stores}
                projectCalendar={projectCalendar}
                properties={properties}
                fileName={fileName}
              />
              <PrintButton
                controller={shown.controller}
                taskStore={shown.taskStore}
                options={{
                  title: fileName,
                  taskList: {
                    categories: CATEGORIES,
                    properties,
                    columns,
                    dateFormat,
                    baselineStore: baselines.shownStore,
                  },
                  layers: chartLayers,
                  criticalPathScope,
                }}
              />
              <IconButton
                onClick={toggleTheme}
                title={themeTitle}
                aria-label={themeTitle}
              >
                <ThemeIcon variant={theme === 'light' ? 'moon' : 'sun'} />
              </IconButton>
            </div>
          </>
        }
      />

      <Body style={{ padding: '8px' }}>
        <Gantt
          controller={shown.controller}
          taskStore={shown.taskStore}
          editable={groupBy === null}
          autoScheduling={autoScheduling}
          taskListCollapsible={false}
        >
          <Gantt.Container gap={8}>
            {sidebarOpen && (
              <Gantt.TaskList
                categories={CATEGORIES}
                properties={properties}
                onPropertiesChange={setProperties}
                columns={columns}
                onColumnsChange={setColumns}
                filter={filter}
                onFilterChange={setFilter}
                groupBy={groupBy}
                onGroupByChange={setGroupBy}
                dateFormat={dateFormat}
                onDateFormatChange={setDateFormat}
                baselineStore={baselines.shownStore}
                variant="island"
                width={sidebarWidth}
                onWidthChange={setSidebarWidth}
                emptyPlaceholder={<EmptyPlaceholder title="No tasks" />}
              />
            )}
            <Gantt.Chart>
              <Gantt.TimelineHeader />
              <Gantt.ScrollContainer>{chartLayers}</Gantt.ScrollContainer>
            </Gantt.Chart>
          </Gantt.Container>
        </Gantt>

        <FloatingToolbar>
          <FloatingToolbarSection>
            <FloatingToolbarField label="Sample:">
              <Select
                value={importedProject ? '' : sampleSize}
                onChange={handleSampleSizeChange}
                title="Sample size"
              >
                {importedProject && <option value="">{importedProject.fileName}</option>}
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
                value={shown.controller.getTimelineConfig().unit}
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

            <FloatingToolbarField label="Baseline:">
              <Select
                value={baselines.shown?.id ?? ''}
                onChange={(e) => baselines.show(e.target.value)}
                title="Baseline to compare with"
              >
                <option value="">Off</option>
                {baselines.baselines.map(({ id, name, createdAt }) => (
                  <option
                    key={id}
                    value={id}
                  >
                    {createdAt ? `${name} (${createdAt.toLocaleDateString()})` : name}
                  </option>
                ))}
              </Select>
            </FloatingToolbarField>
          </FloatingToolbarSection>

          <FloatingToolbarDivider />

          <FloatingToolbarSection>
            <Button onClick={() => shown.controller.expandAll()}>Expand all</Button>
            <Button onClick={() => shown.controller.collapseAll()}>Collapse all</Button>
            <Button onClick={handleRemoveAll}>Remove all</Button>
            <Button onClick={() => shown.controller.scrollToToday()}>Today</Button>
            <Button onClick={() => setCriticalPathEnabled((prev) => !prev)}>
              {criticalPathEnabled ? 'Hide critical path' : 'Show critical path'}
            </Button>
            <Button onClick={() => setCriticalPathScope((prev) => (prev === 'project' ? 'chain' : 'project'))}>
              {criticalPathScope === 'project' ? 'Critical path: project' : 'Critical path: chains'}
            </Button>
            <Button onClick={() => setAutoScheduling((prev) => !prev)}>
              {autoScheduling ? 'Auto-scheduling: on' : 'Auto-scheduling: off'}
            </Button>
            <Button onClick={handleBaselineSave}>Save baseline</Button>
            {baselines.shown && <Button onClick={() => handleBaselineRemove(baselines.shown!)}>Delete baseline</Button>}
          </FloatingToolbarSection>
        </FloatingToolbar>
      </Body>
    </Layout>
  )
}

function getTimelineRange(tasks: readonly ITaskInput[]): Pick<ITimelineConfig, 'endDate' | 'startDate'> {
  let earliest = Infinity
  let latest = -Infinity
  for (const { startDate, endDate } of tasks) {
    if (startDate !== undefined) {
      earliest = Math.min(earliest, new Date(startDate).getTime())
      latest = Math.max(latest, new Date(endDate ?? startDate).getTime())
    }
  }

  const start = new Date(tasks.length > 0 ? earliest : Date.now())
  const end = new Date(tasks.length > 0 ? latest : Date.now())
  start.setUTCDate(start.getUTCDate() - DAYS_BEFORE_FIRST_TASK)
  end.setUTCDate(end.getUTCDate() + DAYS_AFTER_LAST_TASK)
  return { startDate: start, endDate: end }
}
