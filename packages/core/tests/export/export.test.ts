import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'vitest'

import { GanttController } from '@/controller'
import { TaskStore } from '@/core'
import { toCsv, toXlsx } from '@/export'

describe('export', () => {
  let taskStore: TaskStore
  let gantt: GanttController

  beforeEach(() => {
    taskStore = new TaskStore()
    gantt = new GanttController({ taskStore })
    gantt.addTasks([
      { id: 'launch', name: 'Launch', type: 'milestone', startDate: '2024-01-12' },
      { id: 'phase', name: 'Walls, "north" & <south>', type: 'summary' },
      // From Friday until Monday
      { id: 'a', name: '=1+1', parentId: 'phase', startDate: '2024-01-05', endDate: '2024-01-09', progress: 50 },
      { id: 'b', name: 'Dämmung', parentId: 'phase', startDate: '2024-01-09', endDate: '2024-01-10' },
    ])
    gantt.addDependencies([{ predecessorId: 'a', successorId: 'b', type: 'FS' }])
    taskStore.setCollapsed('phase', true)
  })

  test('csv has all tasks, also of collapsed summaries', () => {
    assert.deepEqual(toCsv(gantt, taskStore).split('\r\n'), [
      '\uFEFF#,Name,Level,Start,End,Duration (days),Progress,Predecessors',
      '1,Launch,1,2024-01-12,2024-01-12,0,,',
      '2,"Walls, ""north"" & <south>",1,2024-01-05,2024-01-09,3,,',
      "3,'=1+1,2,2024-01-05,2024-01-08,2,50%,",
      '4,Dämmung,2,2024-01-09,2024-01-09,1,0%,3',
    ])
  })

  test('xlsx has real dates and percentages, and groups subtasks', () => {
    // The zip isn't compressed
    const content = new TextDecoder().decode(toXlsx(gantt, taskStore))

    assert.ok(content.includes('Walls, "north" &amp; &lt;south&gt;</t>'))
    assert.ok(
      content.includes(
        '<row outlineLevel="1"><c s="0"><v>3</v></c><c s="5" t="inlineStr"><is><t xml:space="preserve">=1+1</t></is></c>' +
          '<c s="2"><v>45296</v></c><c s="2"><v>45299</v></c><c s="0"><v>2</v></c><c s="3"><v>0.5</v></c><c/></row>'
      )
    )
  })
})
