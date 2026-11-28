import { IViewportAxis } from '@/types/viewport.ts'
import { IIndexVirtualization } from '@/virtualization/IndexVirualization.ts'

export type IVisibleItem<TypeT> = {
  index: number
  item: TypeT
}

export interface IDataVirtualization<TypeT> {
  computeVisible(viewport: IViewportAxis): {
    visibleData: IVisibleItem<TypeT>[]
    startIndexInclusive: number
    endIndexInclusive: number
  }
}

export class DataVirtualization<TypeT> implements IDataVirtualization<TypeT> {
  constructor(
    readonly indexVirtualization: IIndexVirtualization,
    readonly dataByIndex: (index: number) => TypeT
  ) {}

  computeVisible(viewport: IViewportAxis): {
    visibleData: IVisibleItem<TypeT>[]
    startIndexInclusive: number
    endIndexInclusive: number
  } {
    const { startIndexInclusive, endIndexInclusive } = this.indexVirtualization.computeVisible(viewport)
    const visibleData: IVisibleItem<TypeT>[] = []
    for (let i = startIndexInclusive; i <= endIndexInclusive; i++) {
      const data = this.dataByIndex(i)
      visibleData.push({
        index: i,
        item: data,
      })
    }
    return { visibleData, startIndexInclusive, endIndexInclusive }
  }
}
