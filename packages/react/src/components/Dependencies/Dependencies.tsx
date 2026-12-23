import type { DependencyId, IPoint } from '@arktikum/gantt-core'
import type { ReactNode } from 'react'

import { routeDependency } from '@arktikum/gantt-core'
import { Fragment, useCallback, useRef } from 'react'

import { ConnectionPreviewLine, DependencyLine } from '@/components'
import { getConnectionPoint } from '@/connector.ts'
import { useConnectionDragContext } from '@/context/index.ts'
import { useContentOffset, useDependencyPaths, useGantt } from '@/hooks/index.ts'
import { resolveDependencyType } from '@/hooks/useConnectionDrag.ts'
import { useDependencySelection } from '@/hooks/useDependencySelection.ts'
import { useVisibleTasks } from '@/hooks/useVisibleTasks.ts'

import type { DependencyLineProps } from './DependencyLine.tsx'

import styles from './Dependencies.module.css'

export interface DependenciesProps {
  className?: string
  renderLine?: (props: DependencyLineProps) => ReactNode
}

export function Dependencies({ className, renderLine }: DependenciesProps) {
  const controller = useGantt()
  const dependencyPaths = useDependencyPaths()
  const taskLayouts = useVisibleTasks()
  const connectionDrag = useConnectionDragContext()
  const { selectedDependencyId, selectDependency, clearDependencySelection } = useDependencySelection()
  const svgRef = useRef<SVGSVGElement>(null)

  const { offsetX, offsetY } = useContentOffset()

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

  let previewPoints: readonly IPoint[] | null = null

  if (connectionDrag?.connectionDragState && svgRef.current) {
    const { sourceTaskId, sourceSide, targetTaskId, targetSide, cursorX, cursorY } = connectionDrag.connectionDragState
    const source = taskLayouts.find((it) => it.id === sourceTaskId)
    const target = targetTaskId !== null ? taskLayouts.find((it) => it.id === targetTaskId) : undefined

    if (source) {
      const svgRect = svgRef.current.getBoundingClientRect()
      const attachedEnd = target && targetSide ? getConnectionPoint(target, targetSide) : null
      const cursor = { x: cursorX - svgRect.left + offsetX, y: cursorY - svgRect.top + offsetY }

      previewPoints = routeDependency(
        resolveDependencyType(sourceSide, targetSide),
        getConnectionPoint(source, sourceSide),
        attachedEnd ?? cursor,
        attachedEnd ? controller.getRowHeight() : 0
      )
    }
  }

  return (
    <>
      <div className={`${styles.dependencies} ${className ?? ''}`}>
        <svg
          ref={svgRef}
          className={styles.svg}
          onClick={handleSvgClick}
        >
          <defs>
            <marker
              id="arrowhead"
              markerWidth="6"
              markerHeight="6"
              refX="6"
              refY="3"
              orient="auto"
            >
              <polygon
                className={styles.arrowHead}
                points="0 0, 6 3, 0 6"
              />
            </marker>
            <marker
              id="arrowhead-critical"
              markerWidth="6"
              markerHeight="6"
              refX="6"
              refY="3"
              orient="auto"
            >
              <polygon
                className={`${styles.arrowHead} ${styles.critical}`}
                points="0 0, 6 3, 0 6"
              />
            </marker>
            <marker
              id="arrowhead-selected"
              markerWidth="6"
              markerHeight="6"
              refX="6"
              refY="3"
              orient="auto"
            >
              <polygon
                className={styles.arrowHeadSelected}
                points="0 0, 6 3, 0 6"
              />
            </marker>
            <marker
              id="arrowhead-preview"
              markerWidth="6"
              markerHeight="6"
              refX="6"
              refY="3"
              orient="auto"
            >
              <polygon
                className={styles.arrowHeadPreview}
                points="0 0, 6 3, 0 6"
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
        </svg>
      </div>
      {previewPoints && (
        <svg className={styles.previewLayer}>
          <ConnectionPreviewLine
            points={previewPoints}
            offsetX={offsetX}
            offsetY={offsetY}
          />
        </svg>
      )}
    </>
  )
}
