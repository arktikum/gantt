import { IViewportAxis } from '@/types/viewport.ts'

export interface IIndexVirtualization {
  computeVisible(viewport: IViewportAxis): { startIndexInclusive: number; endIndexInclusive: number }
}

export class ConstantHeightIndexVirtualization implements IIndexVirtualization {
  constructor(
    readonly itemHeight: number,
    readonly itemCount: number,
    readonly overscanItemCount: number = 0
  ) {}

  computeVisible(viewport: IViewportAxis): { startIndexInclusive: number; endIndexInclusive: number } {
    const firstVisibleIndex = Math.min(
      this.itemCount - 1,
      Math.max(0, Math.floor(viewport.scrollPosition / this.itemHeight))
    )
    const visibleIndexesCount = Math.ceil(viewport.visibleSize / this.itemHeight)

    const startIndex = Math.max(0, firstVisibleIndex - this.overscanItemCount)
    const endIndex = Math.min(this.itemCount - 1, firstVisibleIndex + visibleIndexesCount + this.overscanItemCount)

    return {
      startIndexInclusive: startIndex,
      endIndexInclusive: endIndex,
    }
  }
}
