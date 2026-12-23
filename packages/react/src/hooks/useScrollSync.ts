import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'

import { useGantt } from './useGantt.ts'
import { useViewport } from './useViewport.ts'

// Browsers snap scroll offsets to device pixels, so only bigger differences mean the position was clamped.
const CLAMP_TOLERANCE_PX = 1

type ScrollAxis = 'x' | 'y'
type ScrollPosition = Partial<Record<ScrollAxis, number>>

const SCROLL_PROPERTY = { x: 'scrollLeft', y: 'scrollTop' } as const

export interface UseScrollSyncOptions {
  /** Axes the element scrolls along. Must be a stable reference. */
  axes: readonly ScrollAxis[]
  /** Correct the viewport when the requested position is outside the scrollable range of the element. */
  reportClamped?: boolean
}

/**
 * Keeps the scroll position of a natively scrolled element and the viewport in sync.
 */
export function useScrollSync(
  element: HTMLElement | null,
  { axes, reportClamped = false }: UseScrollSyncOptions
): void {
  const controller = useGantt()
  const { viewport } = useViewport()
  const writtenRef = useRef<ScrollPosition | null>(null)
  const reportedRef = useRef<ScrollPosition>({})

  const applyViewport = useCallback((): ScrollPosition => {
    const clamped: ScrollPosition = {}
    if (!element) return clamped

    for (const axis of axes) {
      const property = SCROLL_PROPERTY[axis]
      const target = controller.viewport[axis]
      // A position reported by this element may already be outdated, and writing it back would
      // pull the content backwards and interrupt momentum scrolling.
      if (target === reportedRef.current[axis] || target === element[property]) continue

      element[property] = target
      const actual = element[property]
      writtenRef.current = { ...writtenRef.current, [axis]: actual }
      reportedRef.current = { ...reportedRef.current, [axis]: undefined }
      if (Math.abs(actual - target) >= CLAMP_TOLERANCE_PX) clamped[axis] = actual
    }
    return clamped
  }, [axes, controller, element])

  // Follow the viewport without waiting for React, so that the element lags behind
  // the one being scrolled as little as possible.
  useEffect(() => {
    return controller.on('viewport:changed', () => {
      applyViewport()
    })
  }, [applyViewport, controller])

  // The content size may change together with the viewport, so clamping is only final after the render.
  useLayoutEffect(() => {
    const clamped = applyViewport()
    if (reportClamped && Object.keys(clamped).length > 0) {
      reportedRef.current = { ...reportedRef.current, ...clamped }
      controller.setViewport(clamped)
    }
  }, [applyViewport, controller, reportClamped, viewport.x, viewport.y])

  useEffect(() => {
    if (!element) return
    let frame = 0

    const handleScroll = () => {
      const written = writtenRef.current
      writtenRef.current = null

      // Skip scroll events caused by programmatic sync
      const isWritten = (axis: ScrollAxis) =>
        element[SCROLL_PROPERTY[axis]] === (written?.[axis] ?? controller.viewport[axis])
      if (written && axes.every(isWritten)) return

      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const position: ScrollPosition = {}
        for (const axis of axes) {
          position[axis] = element[SCROLL_PROPERTY[axis]]
        }
        reportedRef.current = position
        controller.setViewport(position)
      })
    }

    element.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      element.removeEventListener('scroll', handleScroll)
    }
  }, [axes, controller, element])
}
