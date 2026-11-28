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
      </header>

      <div className={styles.ganttWrapper}>
        <Gantt
          controller={gantt}
          taskStore={taskStore}
        >
          <Gantt.Container>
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
