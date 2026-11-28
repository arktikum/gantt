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

  // Sync scroll position with viewport (useLayoutEffect to avoid visible jitter).
  // Compare exactly instead of using a >1px dead-zone: the dead-zone quantizes the
  // follower surface into ~1px steps, which reads as micro-jumps when macOS
  // momentum scroll decelerates below ~1px/frame.
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return

    const shouldSyncX = el.scrollLeft !== viewport.x
    const shouldSyncY = el.scrollTop !== viewport.y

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
