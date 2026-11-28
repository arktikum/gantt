import type { ReactNode, UIEvent } from 'react'

import { useCallback, useLayoutEffect, useRef } from 'react'

import { useLayout, useViewport } from '@/hooks/index.ts'

import styles from './ScrollContainer.module.css'

export interface ScrollContainerProps {
  children?: ReactNode
  className?: string
}

export function ScrollContainer({ children, className }: ScrollContainerProps) {
  const { viewport, setViewport } = useViewport()
  const layout = useLayout()
  const scrollRef = useRef<HTMLDivElement>(null)
  const isSyncingRef = useRef(false)
  const rafRef = useRef(0)

  // Sync scroll position with viewport (useLayoutEffect to avoid visible jitter)
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return

    const shouldSyncX = Math.abs(el.scrollLeft - viewport.x) > 1
    const shouldSyncY = Math.abs(el.scrollTop - viewport.y) > 1

    if (shouldSyncX || shouldSyncY) {
      isSyncingRef.current = true
      if (shouldSyncX) {
        el.scrollLeft = viewport.x
      }
      if (shouldSyncY) {
        el.scrollTop = viewport.y
      }
    }
  }, [viewport.x, viewport.y])

  const handleScroll = useCallback(
    (e: UIEvent<HTMLDivElement>) => {
      // Skip scroll events caused by programmatic sync
      if (isSyncingRef.current) {
        isSyncingRef.current = false
        return
      }

      const target = e.currentTarget
      cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(() => {
        setViewport({
          x: target.scrollLeft,
          y: target.scrollTop,
        })
      })
    },
    [setViewport]
  )

  return (
    <div
      ref={scrollRef}
      className={`${styles.scrollContainer} ${className ?? ''}`}
      onScroll={handleScroll}
    >
      <div
        className={styles.scrollContent}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: layout.totalWidth,
          height: layout.totalHeight,
        }}
      ></div>
      <div
        className={styles.virtualizedContent}
        style={{
          position: 'sticky',
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          zIndex: 1,
        }}
      >
        {children}
      </div>
    </div>
  )
}
