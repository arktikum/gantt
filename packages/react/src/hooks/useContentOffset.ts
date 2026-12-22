import { useLayout } from './useLayout.ts'
import { useViewport } from './useViewport.ts'

export interface ContentOffset {
  offsetX: number
  offsetY: number
}

/**
 * Offset to subtract from chart coordinates to position an element inside <ScrollContainer/>.
 *
 * Horizontally the browser scrolls the content itself, so only the part native scrolling can't cover
 * remains: 0 for regular charts, non-zero when the timeline is wider than the max scroll size (scaleX > 1).
 * Vertically the content is pinned to the viewport, so the whole scroll position is subtracted.
 */
export function useContentOffset(): ContentOffset {
  const { viewport } = useViewport()
  const layout = useLayout()

  return {
    offsetX: viewport.x * (layout.scaleX - 1),
    offsetY: viewport.y * layout.scaleY,
  }
}
