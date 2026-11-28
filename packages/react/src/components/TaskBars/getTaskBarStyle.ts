import type { ITaskComputed } from '@arktikum/evergantt-core'
import type { CSSProperties } from 'react'

/**
 * Computes the absolutely-positioned style for a regular task bar.
 *
 * Useful when implementing a custom bar via `renderTaskBar` — you can keep
 * the library's layout math and only customize the visual.
 */
export function getTaskBarStyle(task: ITaskComputed, offsetX: number, offsetY: number): CSSProperties {
  return {
    left: task.layout.bar.x - offsetX,
    top: task.layout.bar.y - offsetY,
    width: task.layout.bar.width,
    height: task.layout.bar.height,
  }
}
