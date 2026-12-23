import { useLayout } from './useLayout.ts'
import { usePinnedAxes } from './usePinnedAxes.ts'

export interface ContentOffset {
  offsetX: number
  offsetY: number
}

/**
 * Offset to subtract from chart coordinates to position an element inside <ScrollContainer/>.
 *
 * It is 0 along the axes scrolled by the browser, and the whole scroll position along the pinned ones.
 */
export function useContentOffset(): ContentOffset {
  const layout = useLayout()
  const pinned = usePinnedAxes()

  return {
    offsetX: pinned.x ? layout.scrollX : 0,
    offsetY: pinned.y ? layout.scrollY : 0,
  }
}
