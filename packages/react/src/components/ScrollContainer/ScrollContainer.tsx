import type { ReactNode, UIEvent } from 'react'

import { useCallback, useLayoutEffect, useRef } from 'react'

import { useLayout, useViewport } from '@/hooks/index.ts'

import styles from './ScrollContainer.module.css'

// Browsers snap scroll offsets to device pixels, so only bigger differences mean the position was clamped.
const CLAMP_TOLERANCE_PX = 1

interface ScrollPosition {
  x: number
  y: number
}

export interface ScrollContainerProps {
  children?: ReactNode
  className?: string
}

export function ScrollContainer({ children, className }: ScrollContainerProps) {
  const { viewport, setViewport } = useViewport()
  const layout = useLayout()
  const scrollRef = useRef<HTMLDivElement>(null)
  const writtenRef = useRef<ScrollPosition | null>(null)
  const rafRef = useRef(0)
  const reportedRef = useRef<ScrollPosition | null>(null)

  // Sync scroll position with viewport (useLayoutEffect to avoid visible jitter).
  // Compare exactly instead of using a >1px dead-zone: the dead-zone quantizes the
  // follower surface into ~1px steps, which reads as micro-jumps when macOS
  // momentum scroll decelerates below ~1px/frame.
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return

    // A position reported by this element may already be outdated, and writing it back would
    // pull the content backwards and interrupt momentum scrolling.
    const reported = reportedRef.current
    const shouldSyncX = viewport.x !== reported?.x && el.scrollLeft !== viewport.x
    const shouldSyncY = viewport.y !== reported?.y && el.scrollTop !== viewport.y

    if (shouldSyncX || shouldSyncY) {
      if (shouldSyncX) {
        el.scrollLeft = viewport.x
      }
      if (shouldSyncY) {
        el.scrollTop = viewport.y
      }

      const actual = { x: el.scrollLeft, y: el.scrollTop }
      writtenRef.current = actual
      reportedRef.current = null

      // The requested position may be outside the scrollable range. The content follows the element while
      // the header follows the viewport, so report the clamped position to keep them aligned.
      const isClampedX = shouldSyncX && Math.abs(actual.x - viewport.x) >= CLAMP_TOLERANCE_PX
      const isClampedY = shouldSyncY && Math.abs(actual.y - viewport.y) >= CLAMP_TOLERANCE_PX
      if (isClampedX || isClampedY) {
        reportedRef.current = actual
        setViewport(actual)
      }
    }
  }, [viewport.x, viewport.y, setViewport])

  const handleScroll = useCallback(
    (e: UIEvent<HTMLDivElement>) => {
      const target = e.currentTarget
      const written = writtenRef.current
      writtenRef.current = null

      // Skip scroll events caused by programmatic sync
      if (written && target.scrollLeft === written.x && target.scrollTop === written.y) return

      cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(() => {
        const position = { x: target.scrollLeft, y: target.scrollTop }
        reportedRef.current = position
        setViewport(position)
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
        style={{ width: layout.totalWidth }}
      >
        {children}
      </div>
    </div>
  )
}
