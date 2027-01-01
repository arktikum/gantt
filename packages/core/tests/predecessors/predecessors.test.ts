import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'vitest'

import { GanttController } from '@/controller'
import { TaskStore } from '@/core'
import { bindHistory } from '@/history'
import { getPredecessorsError, getPredecessorsText, setPredecessors } from '@/predecessors'

describe('predecessors', () => {
  let taskStore: TaskStore
  let gantt: GanttController

  const getText = (taskId: string) => getPredecessorsText(gantt, taskStore, taskId)
  const setText = (taskId: string, text: string) => setPredecessors(gantt, taskStore, taskId, text)
  const getError = (taskId: string, text: string) => getPredecessorsError(gantt, taskStore, taskId, text)

  /** Rows: 1 a, 2 summary, 3 b, 4 c */
  beforeEach(() => {
    taskStore = new TaskStore()
    gantt = new GanttController({ taskStore })
    gantt.addTasks([
      { id: 'a', name: 'a' },
      { id: 'summary', name: 'summary', type: 'summary' },
      { id: 'b', name: 'b', parentId: 'summary' },
      { id: 'c', name: 'c' },
    ])
  })

  test.each([
    ['1', '1'],
    ['3, 1', '1, 3'],
    ['1fs', '1'],
    ['1ss;3', '1SS, 3'],
    ['1+2d', '1FS+2 days'],
    [' 1 FF - 1 day ', '1FF-1 day'],
    ['1SF+0.5', '1SF+0.5 days'],
    ['1, 1', '1'],
    ['1,3', '1, 3'],
    ['1+1, 3', '1FS+1 day, 3'],
    ['1+1d,3', '1FS+1 day, 3'],
    ['1+1.5,3', '1FS+1.5 days, 3'],
    ['', ''],
  ])('should read %j', (text, expected) => {
    assert.equal(getError('c', text), undefined)
    setText('c', text)
    assert.equal(getText('c'), expected)
  })

  test.each([
    'x',
    '1XX',
    '1FS+',
    '1 3',
    '1FS+2 weeks',
    '1FS+99999',
    '1FS+1,3',
    '3, 1 - 1,5 days',
    '9',
    '0',
    '4',
    '1, 9',
  ])('should not accept %j', (text) => {
    assert.notEqual(getError('c', text), undefined)
  })

  test('should not accept a circle', () => {
    setText('b', '1')
    setText('c', '3')

    assert.notEqual(getError('a', '4'), undefined)
    assert.notEqual(getError('b', '2'), undefined)
    assert.equal(getError('c', '1, 3'), undefined)
  })

  test('should only replace the changed links, in one undo step', () => {
    setText('c', '1, 3')
    const [kept] = gantt.getPredecessors('c')
    const history = bindHistory(gantt)

    setText('c', '1, 3SS')
    assert.equal(getText('c'), '1, 3SS')
    assert.equal(gantt.getPredecessors('c').includes(kept!), true)

    history.back()
    assert.equal(getText('c'), '1, 3')
  })

  test('should follow the row numbers of collapsed and added tasks', () => {
    setText('c', '3')
    gantt.setCollapsed('summary', true)
    assert.equal(getText('c'), '3')

    gantt.addTaskAfter({ name: 'new' }, 'a')
    assert.equal(getText('c'), '4')
  })
})
