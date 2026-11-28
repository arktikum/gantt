import type { GanttController, TimeScaleUnit } from '@arktikum/evergantt-core'

import { type ChangeEvent, useCallback } from 'react'

import { Button } from '@/components/Button/index.ts'
import { Select } from '@/components/Select/index.ts'

import styles from './FloatingToolbar.module.css'

const SAMPLE_SIZES = [10, 100, 1_000, 10_000, 100_000, 1_000_000] as const
const TIME_UNITS: TimeScaleUnit[] = ['hour', 'day', 'week', 'month', 'quarter', 'year']

export interface FloatingToolbarProps {
  controller: GanttController
  sampleSize: number
  onSampleSizeChange: (size: number) => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
}

export function FloatingToolbar({
  controller,
  sampleSize,
  onSampleSizeChange,
  theme,
  onToggleTheme,
}: FloatingToolbarProps) {
  const handleSampleSizeChange = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) => onSampleSizeChange(Number(e.target.value)),
    [onSampleSizeChange]
  )

  const handleZoomIn = useCallback(() => {
    const config = controller.getTimelineConfig()
    controller.setZoom(Math.min(config.pixelsPerUnit * 1.5, 200))
  }, [controller])

  const handleZoomOut = useCallback(() => {
    const config = controller.getTimelineConfig()
    controller.setZoom(Math.max(config.pixelsPerUnit / 1.5, 5))
  }, [controller])

  const handleUnitChange = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) => {
      controller.setTimeScaleUnit(e.target.value as TimeScaleUnit)
    },
    [controller]
  )

  return (
    <div className={styles.floatingToolbar}>
      <div className={styles.section}>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Sample:</span>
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
        </label>

        <span className={styles.field}>
          <span className={styles.fieldLabel}>Tasks:</span>
          <span className={styles.fieldValue}>{controller.taskCount.toLocaleString()}</span>
        </span>

        <span className={styles.field}>
          <span className={styles.fieldLabel}>Deps:</span>
          <span className={styles.fieldValue}>{controller.dependencyCount.toLocaleString()}</span>
        </span>

        <div className={styles.field}>
          <span className={styles.fieldLabel}>Theme:</span>
          <Button
            variant="icon"
            onClick={onToggleTheme}
            title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
          >
            {theme === 'light' ? '☾' : '☀'}
          </Button>
        </div>
      </div>

      <span className={styles.divider} />

      <div className={styles.section}>
        <div className={styles.field}>
          <span className={styles.fieldLabel}>Zoom:</span>
          <span className={styles.iconGroup}>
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
          </span>
        </div>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Scale:</span>
          <Select
            value={controller.getTimelineConfig().unit}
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
        </label>
      </div>

      <span className={styles.divider} />

      <div className={styles.section}>
        <Button onClick={() => controller.expandAll()}>Expand all</Button>
        <Button onClick={() => controller.collapseAll()}>Collapse all</Button>
        <Button onClick={() => controller.clear()}>Remove all</Button>
        <Button onClick={() => controller.scrollToToday()}>Today</Button>
      </div>
    </div>
  )
}
