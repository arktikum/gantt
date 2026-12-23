import type { ITimelineColumn } from '@/types'

import { TimelineCalculator } from '@/calculations'
import { IViewportAxis } from '@/types/viewport.ts'
import { isToday } from '@/utils/date.ts'
import { IDataVirtualization, IVisibleItem } from '@/virtualization/DataVirtualization.ts'
import { ConstantHeightIndexVirtualization, IIndexVirtualization } from '@/virtualization/IndexVirualization.ts'

export class TimelineVirtualization implements IDataVirtualization<ITimelineColumn> {
  private _indexVirtualization: IIndexVirtualization

  constructor(
    readonly timeline: TimelineCalculator,
    overscanItemCount: number,
    minWidth: number
  ) {
    const { startDate, endDate, pixelsPerUnit } = this.timeline.config
    const minCount = pixelsPerUnit > 0 ? Math.ceil(minWidth / pixelsPerUnit) : 0
    this._indexVirtualization = new ConstantHeightIndexVirtualization(
      pixelsPerUnit,
      Math.max(this.timeline.getUnitCountBetween(startDate, endDate) + 1, minCount),
      overscanItemCount
    )
  }

  computeVisible(viewport: IViewportAxis): {
    visibleData: IVisibleItem<ITimelineColumn>[]
    startIndexInclusive: number
    endIndexInclusive: number
  } {
    const { startIndexInclusive, endIndexInclusive } = this._indexVirtualization.computeVisible(viewport)
    const startDate = this.timeline.config.startDate
    const timelineUnit = this.timeline.config.unit
    const visibleData: IVisibleItem<ITimelineColumn>[] = []

    const pixelsPerUnit = this.timeline.config.pixelsPerUnit

    for (let i = startIndexInclusive; i <= endIndexInclusive; i++) {
      const current = this.timeline.addUnit(startDate, timelineUnit, i)
      const next = this.timeline.addUnit(startDate, timelineUnit, i + 1)
      // Use index-based calculation for consistent positioning with offsetX
      const x = i * pixelsPerUnit
      const width = pixelsPerUnit

      visibleData.push({
        index: i,
        item: {
          date: new Date(current),
          endDate: new Date(next.getTime() - 1), // End of this column
          label: this.timeline.formatDate(current, timelineUnit),
          x,
          width,
          isWeekend: this.timeline.isWeekendColumn(current),
          isHoliday: this.timeline.isHolidayColumn(current),
          isToday: isToday(current),
        },
      })
    }

    return { visibleData, startIndexInclusive, endIndexInclusive }
  }
}
