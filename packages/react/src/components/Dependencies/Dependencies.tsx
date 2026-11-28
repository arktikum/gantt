import type { DependencyId } from '@arktikum/evergantt-core'
import type { ReactNode } from 'react'

import { Fragment, useCallback, useRef } from 'react'

import { ConnectionPreviewLine, DependencyLine } from '@/components'
import { CONNECTOR_OFFSET, MILESTONE_CONNECTOR_OFFSET } from '@/connector.ts'
import { useConnectionDragContext } from '@/context/index.ts'
import { useDependencyPaths, useLayout, useViewport } from '@/hooks/index.ts'
import { useDependencySelection } from '@/hooks/useDependencySelection.ts'
import { useVisibleTasks } from '@/hooks/useVisibleTasks.ts'

import type { DependencyLineProps } from './DependencyLine.tsx'

import styles from './Dependencies.module.css'

export interface DependenciesProps {
  className?: string
  renderLine?: (props: DependencyLineProps) => ReactNode
}

export function Dependencies({ className, renderLine }: DependenciesProps) {
  const dependencyPaths = useDependencyPaths()
  const layout = useLayout()
  const {viewport} = useViewport()
  const taskLayouts = useVisibleTasks()
  const connectionDrag = useConnectionDragContext()
  const { selectedDependencyId, selectDependency, clearDependencySelection } = useDependencySelection()
  const svgRef = useRef<SVGSVGElement>(null)

  const offsetX = viewport.x * layout.scaleX
  const offsetY = viewport.y * layout.scaleY

  const handleDependencyClick = useCallback(
    (dependencyId: DependencyId) => {
      selectDependency(dependencyId)
    },
    [selectDependency]
  )

  const handleSvgClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === svgRef.current) {
        clearDependencySelection()
      }
    },
    [clearDependencySelection]
  )

  let previewLine: { x1: number; y1: number; x2: number; y2: number } | null = null

  if (connectionDrag?.connectionDragState && svgRef.current) {
    const { sourceTaskId, sourceSide, cursorX, cursorY } = connectionDrag.connectionDragState
    const sourceLayout = taskLayouts.find((tl) => tl.id === sourceTaskId)

    if (sourceLayout) {
      const { bar } = sourceLayout.layout
      const isMilestone = sourceLayout.task.type === 'milestone'
      const sourceX = isMilestone
        ? bar.x - MILESTONE_CONNECTOR_OFFSET
        : sourceSide === 'end'
          ? bar.x + bar.width + CONNECTOR_OFFSET
          : bar.x - CONNECTOR_OFFSET
      const sourceY = bar.y + bar.height / 2

      const svgRect = svgRef.current.getBoundingClientRect()

      previewLine = {
        x1: sourceX - offsetX,
        y1: sourceY - offsetY,
        x2: cursorX - svgRect.left,
        y2: cursorY - svgRect.top,
      }
    }
  }

  return (
    <div className={`${styles.dependencies} ${className ?? ''}`}>
      <svg
        ref={svgRef}
        className={styles.svg}
        onClick={handleSvgClick}
      >
        <defs>
          <marker
            id="arrowhead"
            markerWidth="8"
            markerHeight="6"
            refX="8"
            refY="3"
            orient="auto"
          >
            <polygon
              className={styles.arrowHead}
              points="0 0, 8 3, 0 6"
            />
          </marker>
          <marker
            id="arrowhead-critical"
            markerWidth="8"
            markerHeight="6"
            refX="8"
            refY="3"
            orient="auto"
          >
            <polygon
              className={`${styles.arrowHead} ${styles.critical}`}
              points="0 0, 8 3, 0 6"
            />
          </marker>
          <marker
            id="arrowhead-selected"
            markerWidth="8"
            markerHeight="6"
            refX="8"
            refY="3"
            orient="auto"
          >
            <polygon
              className={styles.arrowHeadSelected}
              points="0 0, 8 3, 0 6"
            />
          </marker>
          <marker
            id="arrowhead-preview"
            markerWidth="8"
            markerHeight="6"
            refX="8"
            refY="3"
            orient="auto"
          >
            <polygon
              className={styles.arrowHeadPreview}
              points="0 0, 8 3, 0 6"
            />
          </marker>
        </defs>
        {dependencyPaths.map((path) => {
          const lineProps: DependencyLineProps = {
            path,
            offsetX,
            offsetY,
            isSelected: path.dependencyId === selectedDependencyId,
            onClick: handleDependencyClick,
          }
          return renderLine ? (
            <Fragment key={path.dependencyId}>{renderLine(lineProps)}</Fragment>
          ) : (
            <DependencyLine
              key={path.dependencyId}
              {...lineProps}
            />
          )
        })}
        {previewLine && (
          <ConnectionPreviewLine
            x1={previewLine.x1}
            y1={previewLine.y1}
            x2={previewLine.x2}
            y2={previewLine.y2}
          />
        )}
      </svg>
    </div>
  )
}
