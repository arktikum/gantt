import { createGantt, TaskStore } from '@arktikum/gantt-core'
import { Gantt } from '@arktikum/gantt-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { FloatingToolbar } from '@/components/FloatingToolbar/index.ts'

import styles from './App.module.css'
import { generateMockData } from './data/mockData.ts'

import '@arktikum/gantt-react/styles.css'

export function App() {
  const [sampleSize, setSampleSize] = useState(100)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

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
    endDate.setDate(endDate.getDate() + 14)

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

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <img
          className={styles.logo}
          src={`${import.meta.env.BASE_URL}icons/arkticum.svg`}
          alt=""
        />
        <h1 className={styles.title}>Arktikum Gantt</h1>
        <a
          className={styles.githubLink}
          href="https://github.com/arktikum/gantt"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="View source on GitHub"
          title="View source on GitHub"
        >
          <svg
            viewBox="0 0 16 16"
            width="20"
            height="20"
            aria-hidden="true"
          >
            <path
              fill="currentColor"
              d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
            />
          </svg>
        </a>
      </header>

      <div className={styles.ganttWrapper}>
        <Gantt
          controller={gantt}
          taskStore={taskStore}
        >
          <Gantt.Container >
            <Gantt.TaskList />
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

        <FloatingToolbar
          controller={gantt}
          sampleSize={sampleSize}
          onSampleSizeChange={(size) => setSampleSize(size)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </div>
    </div>
  )
}
