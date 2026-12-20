import type { ReactNode, UIEvent } from 'react'

import { Fragment, useCallback, useLayoutEffect, useRef, useState } from 'react'

import { CollapseIcon } from '@/components/icons/index.ts'

import styles from './List.module.css'

export type ListItemId = string | number

export interface DropIndicator {
  /** Id of the item the indicator is anchored to (matches `getItemId`). */
  itemId: ListItemId
  /** Render the indicator before or after the anchored item. */
  position: 'before' | 'after'
}

export interface ListRenderMeta {
  /** Drop position for this item, or `null` when it is not a drop target. */
  dropPosition: 'before' | 'after' | null
}

export interface ListProps<T> {
  className?: string
  /** Items to render. */
  items: ReadonlyArray<T>
  /** Stable id for each item, used as the React key. */
  getItemId: (item: T, index: number) => ListItemId
  /**
   * Renders the row content for a single item.
   *
   * The row itself is responsible for drawing its own drop indicator, using
   * `meta.dropPosition`. In virtualized mode the returned content must also
   * position itself absolutely (for example using the item's `y` offset); in
   * simple mode it is rendered in normal document flow.
   */
  renderItem: (item: T, index: number, meta: ListRenderMeta) => ReactNode
  title?: ReactNode
  /** Extra actions rendered in the header (for example an "add" button). */
  headerActions?: ReactNode
  /** When true, renders a collapse button and hides the list while collapsed. */
  collapsible?: boolean
  /** Controlled collapsed state. */
  collapsed?: boolean
  /** Called when the collapse button is clicked. */
  onCollapse?: () => void
  /** Icon for the collapse button. */
  collapseIcon?: ReactNode
  minWidth?: number
  maxWidth?: number
  onWidthChange?: (width: number) => void

  /**
   * Virtualization is enabled when `totalHeight`, `scrollTop` and
   * `onScrollTopChange` are all provided. When omitted, the list renders its
   * items as a plain scrollable list with no external scroll sync.
   */
  totalHeight?: number
  scrollTop?: number
  onScrollTopChange?: (scrollTop: number) => void
  /** Row-anchored drop indicator, applied in both rendering modes. */
  dropIndicator?: DropIndicator | null
}

/**
 * Generic list shell.
 *
 * It owns the presentational chrome shared by list-like sidebars: the header,
 * the scroll container, a resizable width, an optional collapse button and
 * drop-target propagation. It knows nothing about tasks, stores or other
 * domain state — items are rendered via `renderItem`.
 *
 * Two rendering modes:
 * - Virtualized (default when `totalHeight`/`scrollTop`/`onScrollTopChange`
 *   are provided): a spacer sets the scrollable height and the scroll position
 *   is synced with the external `scrollTop`.
 * - Simple (those props omitted): items are rendered in normal flow and the
 *   container scrolls naturally.
 *
 * Drop indication is row-driven: when `dropIndicator` matches an item, that
 * item receives the drop position via `renderItem`'s `meta.dropPosition` and is
 * expected to render its own marker.
 */
export function List<T>({
  className,
  items,
  getItemId,
  renderItem,
  title,
  headerActions,
  collapsible = false,
  collapsed = false,
  onCollapse,
  collapseIcon,
  minWidth = 160,
  maxWidth = 600,
  onWidthChange,
  totalHeight,
  scrollTop,
  onScrollTopChange,
  dropIndicator = null,
}: ListProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const resizeDragRef = useRef<{ startX: number; startWidth: number } | null>(null)
  const [width, setWidth] = useState<number | null>(null)
  const isSyncingRef = useRef(false)
  const rafRef = useRef(0)

  const virtualized = totalHeight !== undefined && scrollTop !== undefined && onScrollTopChange !== undefined

  // Sync scroll position with the external scroll offset (useLayoutEffect to
  // avoid visible jitter). Exact comparison avoids the ~1px quantization jumps
  // during momentum deceleration.
  useLayoutEffect(() => {
    if (!virtualized || scrollTop === undefined) return

    const el = scrollRef.current
    if (el && el.scrollTop !== scrollTop) {
      isSyncingRef.current = true
      el.scrollTop = scrollTop
    }
  }, [virtualized, scrollTop])

  const handleScroll = useCallback(
    (e: UIEvent<HTMLDivElement>) => {
      if (!virtualized || !onScrollTopChange) return

      // Skip scroll events caused by programmatic sync.
      if (isSyncingRef.current) {
        isSyncingRef.current = false
        return
      }

      const target = e.currentTarget
      cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(() => {
        onScrollTopChange(target.scrollTop)
      })
    },
    [virtualized, onScrollTopChange]
  )

  const handleResizePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const el = listRef.current
    if (!el) return

    e.preventDefault()
    resizeDragRef.current = {
      startX: e.clientX,
      startWidth: el.getBoundingClientRect().width,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }, [])

  const handleResizePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = resizeDragRef.current
      if (!drag) return

      const next = Math.min(maxWidth, Math.max(minWidth, drag.startWidth + e.clientX - drag.startX))
      setWidth(next)
    },
    [minWidth, maxWidth]
  )

  const handleResizePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = resizeDragRef.current
      resizeDragRef.current = null

      if (drag) {
        const next = Math.min(maxWidth, Math.max(minWidth, drag.startWidth + e.clientX - drag.startX))
        setWidth(next)
        onWidthChange?.(next)
      }

      e.currentTarget.releasePointerCapture?.(e.pointerId)
    },
    [minWidth, maxWidth, onWidthChange]
  )

  const renderRows = () =>
    items.map((item, index) => {
      const id = getItemId(item, index)
      const dropPosition = dropIndicator?.itemId === id ? dropIndicator.position : null

      return (
        <Fragment key={id}>{renderItem(item, index, { dropPosition })}</Fragment>
      )
    })

  if (collapsible && collapsed) {
    return null
  }

  return (
    <div
      ref={listRef}
      className={`${styles.list} ${className ?? ''}`}
      style={width !== null ? { width: `${width}px`, minWidth: `${width}px` } : undefined}
    >
      {(title !== undefined || headerActions !== undefined || collapsible) && (
        <div className={styles.header}>
          {title !== undefined && <span>{title}</span>}
          {(headerActions !== undefined || collapsible) && (
            <div className={styles.headerActions}>
              {headerActions}
              {collapsible && (
                <button
                  className={styles.headerAction}
                  type="button"
                  title="Collapse list"
                  aria-label="Collapse list"
                  onClick={onCollapse}
                >
                  {collapseIcon ?? <CollapseIcon />}
                </button>
              )}
            </div>
          )}
        </div>
      )}
      <div
        ref={scrollRef}
        className={styles.rows}
        onScroll={handleScroll}
      >
        {virtualized ? (
          <>
            <div
              className={styles.rowsContent}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                minWidth: '1px',
                height: totalHeight,
              }}
            />
            <div
              style={{
                position: 'sticky',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                zIndex: 1,
              }}
            >
              {renderRows()}
            </div>
          </>
        ) : (
          renderRows()
        )}
      </div>
      <div
        className={styles.resizeHandle}
        onPointerDown={handleResizePointerDown}
        onPointerMove={handleResizePointerMove}
        onPointerUp={handleResizePointerUp}
      />
    </div>
  )
}
