import { useLayout } from './useLayout.ts'

export interface PinnedAxes {
  x: boolean
  y: boolean
}

/**
 * Axes whose content is pinned to the viewport instead of being scrolled by the browser.
 *
 * An axis longer than the max scroll size is scaled down. The browser would move its content slower than
 * the scaled position, and the content would jump on every render that corrects it.
 */
export function usePinnedAxes(): PinnedAxes {
  const { scaleX, scaleY } = useLayout()

  return { x: scaleX > 1, y: scaleY > 1 }
}
