import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'vitest'

import { GanttController } from '@/controller'
import { TaskStore } from '@/core'
import { toCsv, toXlsx } from '@/export'
import { ITaskProperty } from '@/types'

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
      {
        id: 'a',
        name: '=1+1',
        parentId: 'phase',
        startDate: '2024-01-05',
        endDate: '2024-01-09',
        progress: 50,
        deadline: '2024-01-12',
      },
      { id: 'b', name: 'Dämmung', parentId: 'phase', startDate: '2024-01-09', endDate: '2024-01-10' },
    ])
    gantt.addDependencies([{ predecessorId: 'a', successorId: 'b', type: 'FS' }])
    taskStore.setCollapsed('phase', true)
  })

  test('csv has all tasks, also of collapsed summaries', () => {
    assert.deepEqual(toCsv(gantt, taskStore).split('\r\n'), [
      '\uFEFF#,Name,Level,Start,End,Duration (days),Deadline,Progress,Predecessors',
      '1,Launch,1,2024-01-12,2024-01-12,0,,,',
      '2,"Walls, ""north"" & <south>",1,2024-01-05,2024-01-09,3,,33%,',
      "3,'=1+1,2,2024-01-05,2024-01-08,2,2024-01-11,50%,",
      '4,Dämmung,2,2024-01-09,2024-01-09,1,,0%,3',
    ])
  })

  describe('with custom properties', () => {
    const properties: ITaskProperty[] = [
      { id: 'cost', name: 'Cost', type: 'number', currency: 'USD', summary: 'sum' },
      { id: 'trade', name: 'Trade', type: 'text' },
    ]

    beforeEach(() => {
      gantt.updateTask('a', { properties: { cost: 100.5, trade: '=Walls' } })
      gantt.updateTask('b', { properties: { cost: 20 } })
    })

    test('csv has them after the other columns', () => {
      const rows = toCsv(gantt, taskStore, properties).split('\r\n')
      assert.ok(rows[0]!.endsWith(',Predecessors,Cost,Trade'))
      assert.ok(rows[1]!.endsWith(',,,'))
      assert.ok(rows[2]!.endsWith(',33%,,120.5,'))
      assert.ok(rows[3]!.endsWith(",,100.5,'=Walls"))
    })

    test('xlsx formats them with the currency', () => {
      const content = new TextDecoder().decode(toXlsx(gantt, taskStore, properties))
      const style = Number(content.match(/<c s="(\d+)"><v>120\.5<\/v>/)![1])
      const styles = content.match(/<cellXfs.*<\/cellXfs>/)![0].match(/<xf/g)!
      assert.equal(style, styles.length - properties.length)
      assert.ok(content.includes('<numFmt numFmtId="164" formatCode="#,##0.00 &quot;USD&quot;"/>'))
    })
  })

  test('xlsx has real dates and percentages, and groups subtasks', () => {
    // The zip isn't compressed
    const content = new TextDecoder().decode(toXlsx(gantt, taskStore))

    assert.ok(content.includes('Walls, "north" &amp; &lt;south&gt;</t>'))
    assert.ok(
      content.includes(
        '<row outlineLevel="1"><c s="0"><v>3</v></c><c s="5" t="inlineStr"><is><t xml:space="preserve">=1+1</t></is></c>' +
          '<c s="2"><v>45296</v></c><c s="2"><v>45299</v></c><c s="0"><v>2</v></c><c s="2"><v>45302</v></c><c s="3"><v>0.5</v></c><c/></row>'
      )
    )
  })
})
