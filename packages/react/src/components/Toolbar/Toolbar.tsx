import type { TimeScaleUnit } from '@arktikum/evergantt-core'

import { useCallback } from 'react'

import { useGantt, useViewport } from '@/hooks/index.ts'

import styles from './Toolbar.module.css'

export interface ToolbarProps {
  className?: string
}

const TIME_UNITS: TimeScaleUnit[] = ['hour', 'day', 'week', 'month', 'quarter', 'year']

export function Toolbar({ className }: ToolbarProps) {
  const controller = useGantt()
  const { scrollToToday } = useViewport()

  const handleZoomIn = useCallback(() => {
    const config = controller.getTimelineConfig()
    controller.setZoom(Math.min(config.pixelsPerUnit * 1.5, 200))
  }, [controller])

  const handleZoomOut = useCallback(() => {
    const config = controller.getTimelineConfig()
    controller.setZoom(Math.max(config.pixelsPerUnit / 1.5, 5))
  }, [controller])

  const handleUnitChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      controller.setTimeScaleUnit(e.target.value as TimeScaleUnit)
    },
    [controller]
  )

  const handleExpandAll = useCallback(() => {
    controller.expandAll()
  }, [controller])

  const handleCollapseAll = useCallback(() => {
    controller.collapseAll()
  }, [controller])

  const handleRemoveAll = useCallback(() => {
    controller.clear()
  }, [controller])

  const currentUnit = controller.getTimelineConfig().unit

  return (
    <div className={`${styles.toolbar} ${className ?? ''}`}>
      <div className={styles.group}>
        <span className={styles.label}>Zoom:</span>
        <button
          className={styles.button}
          onClick={handleZoomOut}
          title="Zoom out"
        >
          −
        </button>
        <button
          className={styles.button}
          onClick={handleZoomIn}
          title="Zoom in"
        >
          +
        </button>
      </div>

      <div className={styles.separator} />

      <div className={styles.group}>
        <span className={styles.label}>Scale:</span>
        <select
          className={styles.select}
          value={currentUnit}
          onChange={handleUnitChange}
        >
          {TIME_UNITS.map((unit) => (
            <option
              key={unit}
              value={unit}
            >
              {unit.charAt(0).toUpperCase() + unit.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.separator} />

      <div className={styles.group}>
        <button
          className={styles.button}
          onClick={scrollToToday}
        >
          Today
        </button>
      </div>

      <div className={styles.separator} />

      <div className={styles.group}>
        <button
          className={styles.button}
          onClick={handleExpandAll}
        >
          Expand All
        </button>
        <button
          className={styles.button}
          onClick={handleCollapseAll}
        >
          Collapse All
        </button>
        <button
          className={styles.button}
          onClick={handleRemoveAll}
        >
          Remove All
        </button>
      </div>
    </div>
  )
}
