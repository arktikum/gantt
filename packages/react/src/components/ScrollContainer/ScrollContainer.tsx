import type { ReactNode } from 'react'

import { useEffect, useState } from 'react'

import { useGantt, useLayout } from '@/hooks/index.ts'
import { usePinnedAxes } from '@/hooks/usePinnedAxes.ts'
import { useScrollSync } from '@/hooks/useScrollSync.ts'

import styles from './ScrollContainer.module.css'

const SCROLL_AXES = ['x', 'y'] as const

export interface ScrollContainerProps {
  children?: ReactNode
  className?: string
}

export function ScrollContainer({ children, className }: ScrollContainerProps) {
  const controller = useGantt()
  const layout = useLayout()
  const pinned = usePinnedAxes()
  const [element, setElement] = useState<HTMLDivElement | null>(null)

  useScrollSync(element, { axes: SCROLL_AXES, reportClamped: true })

  useEffect(() => {
    if (!element) return

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry) {
        const { width, height } = entry.contentRect
        controller.setViewport({ width, height })
      }
    })

    observer.observe(element)
    return () => observer.disconnect()
  }, [controller, element])

  return (
    <div
      ref={setElement}
      className={`${styles.scrollContainer} ${className ?? ''}`}
    >
      <div
        className={styles.scrollArea}
        style={{ width: layout.totalWidth, height: layout.totalHeight }}
      />
      <div
        className={styles.scrollContent}
        style={{
          left: pinned.x ? 0 : undefined,
          top: pinned.y ? 0 : undefined,
          width: pinned.x ? '100%' : layout.totalWidth,
          height: pinned.y ? '100%' : layout.totalHeight,
        }}
      >
        {children}
      </div>
    </div>
  )
}
