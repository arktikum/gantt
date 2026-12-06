import type { TimeScaleUnit } from '@arktikum/gantt-core'

import { useEffect, useState } from 'react'

import type ArktikumGanttPlugin from '../main'
import type { ProjectModel } from '../model'
import type { GanttChartHandle } from './GanttChart'

import { buildProjectModel } from '../model'
import { GanttChart } from './GanttChart'

export interface GanttChartAppProps {
  path: string | null
  plugin: ArktikumGanttPlugin
  onReady?: (handle: GanttChartHandle | null) => void
  showToolbar?: boolean
  unit?: TimeScaleUnit
  zoom?: number
}

export function GanttChartApp({ path, plugin, onReady, showToolbar, unit, zoom }: GanttChartAppProps) {
  const [model, setModel] = useState<ProjectModel | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (path === null) {
      setModel(null)
      setError(null)
      return
    }

    let cancelled = false
    buildProjectModel(plugin.app.vault, path)
      .then((nextModel) => {
        if (!cancelled) {
          setModel(nextModel)
          setError(null)
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setModel(null)
          setError(reason instanceof Error ? reason.message : String(reason))
        }
      })

    return () => {
      cancelled = true
    }
  }, [path, plugin])

  if (path === null) {
    return <div className="gantt-view-empty">No project folder selected</div>
  }

  if (error !== null) {
    return <div className="gantt-view-error">{error}</div>
  }

  if (model === null) {
    return <div className="gantt-view-empty">Loading…</div>
  }

  return (
    <GanttChart
      model={model}
      plugin={plugin}
      settings={plugin.settings}
      onReady={onReady}
      showToolbar={showToolbar}
      unit={unit}
      zoom={zoom}
    />
  )
}
