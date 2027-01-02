# @arktikum/gantt-core

**Headless, zero-dependency Gantt chart engine.**

[![npm](https://img.shields.io/npm/v/%40arktikum%2Fgantt-core?style=flat-square&color=6366f1)](https://www.npmjs.com/package/@arktikum/gantt-core)
[![License: MIT](https://img.shields.io/badge/license-MIT-6366f1?style=flat-square)](./LICENSE)

`@arktikum/gantt-core` is the complete scheduling engine — tasks, hierarchy, dependencies, critical path, timeline math and virtualization — with **no DOM and no framework**. Use it to build a Gantt UI in React, Vue, Svelte, canvas, SVG or plain TypeScript.

## Features

- **Zero runtime dependencies**
- **Headless** — framework-agnostic, no DOM access
- Task hierarchy: standard, summary and milestone tasks
- Dependencies: `FS`, `SS`, `FF`, `SF` with lag/lead
- Critical path computation
- Virtualized layout engine — only visible rows and columns are returned
- Timeline math from hours to years, with working days and holidays
- Typed event emitter (`on` / `once`) for reactive, custom UIs
- Handles **1M+ tasks** without the render cost scaling

## Install

```bash
pnpm add @arktikum/gantt-core
# or
npm install @arktikum/gantt-core
```

## Quick start

```ts
import { createGantt, TaskStore } from '@arktikum/gantt-core'

const taskStore = new TaskStore()
const gantt = createGantt({
  taskStore,
  timeline: { startDate: new Date('2024-01-01'), endDate: new Date('2024-06-30'), unit: 'day' },
  virtualization: { rowHeight: 36, overscan: 5, headerHeight: 48 },
  criticalPath: { enabled: true, slackThreshold: 0 },
})

gantt.addTasks([
  { id: 't1', name: 'Design', startDate: '2024-01-01', endDate: '2024-01-15', progress: 100 },
  { id: 't2', name: 'Build', startDate: '2024-01-15', endDate: '2024-02-20', progress: 40 },
  { id: 'm1', name: 'Launch', type: 'milestone', startDate: '2024-02-21' },
])
gantt.addDependencies([
  { predecessorId: 't1', successorId: 't2', type: 'FS' },
  { predecessorId: 't2', successorId: 'm1', type: 'FS' },
])

// The virtualized layout only contains what is visible.
const layout = gantt.getLayout()
console.log(layout.visibleRows, layout.totalHeight, layout.totalWidth)

// React to engine changes from any UI layer.
const unsubscribe = gantt.on('tasks:added', ({ tasks }) => {
  console.log('added', tasks)
})
unsubscribe()
```

Dates are read in UTC, so `'2024-01-01'` is the same day in every time zone. JavaScript treats `'2024-01-01T09:00'` and `new Date(2024, 0, 1)` as local time, so use `'2024-01-01T09:00Z'` and `new Date(Date.UTC(2024, 0, 1))` instead.

Set `timeline.snapTo` to `'hour'` or `'day'` to make dragged tasks snap to whole UTC hours or days in every time scale. In a custom renderer, pass dragged dates through `gantt.getTimeline().snapDate(date)`.

## Filter

`gantt.setFilter()` shows only the tasks that match, together with the summaries above them. `null` shows all tasks again:

```ts
gantt.setFilter((task) => task.type === 'task' && !task.finished)
```

Tasks are checked only when you call it, so a task doesn't disappear while the user edits it. The filter only hides rows: dates, sums and the critical path still count all tasks.

## Grouping

`groupTasks` creates another plan only for viewing, where the tasks are in groups instead of their summaries. The given plan doesn't change:

```ts
const grouped = groupTasks(taskStore, (task) => task.properties?.floor?.toString())
const groupedGantt = createGantt({ taskStore: grouped })
```

Groups are sorted by name, and tasks without a group are at the end, in "No value". Pass the names as the third argument for another order. Dependencies aren't copied.

## Deadlines

Any task can have a `deadline`. It never moves the task, and `missesDeadline` of a visible task tells if it ends later. Like `endDate`, it's exclusive, so this task has to end on March 1:

```ts
gantt.updateTask('permit', { deadline: '2024-03-02' })
```

`null` removes the deadline. In the `project` scope, a deadline limits the slack: a task that can't end later without missing it is critical. The deadline of a summary limits all its subtasks.

## Critical path

`criticalPath.scope` sets what a critical task delays: the end of the whole `'project'` (by default) or only of its own `'chain'` of linked tasks. `gantt.setCriticalPathScope()` switches it.

## Working days

`timeline.workingDays` (Monday to Friday by default) and `timeline.holidays` define the working days. The critical path skips the days off, so a weekend between two tasks isn't slack. `gantt.getCalendar()` counts durations in working days:

```ts
const calendar = gantt.getCalendar()

const friday = new Date('2024-01-05')
const endDate = calendar.getEndDate(friday, 3) // 2024-01-10, because the last day is Tuesday
calendar.getDuration({ startDate: friday, endDate }) // 3
calendar.moveTo({ startDate: friday, endDate }, new Date('2024-01-08')) // still 3 working days
```

By default, a working day has 24 hours. Set `timeline.workingHours` to count only these hours, so that a task from 8:00 to 12:00 takes half a day, and a night between two tasks isn't a gap:

```ts
const gantt = createGantt({
  taskStore,
  timeline: {
    workingHours: [
      { from: '08:00', to: '12:00' },
      { from: '13:00', to: '17:00' },
    ],
  },
})
```

Tasks store only their dates, so changing the working days changes durations, but doesn't move tasks. `duration` in `addTask()` and `updateTask()` is still in calendar days.

## Auto-scheduling

`updateTask()` changes only the given task. Call `scheduleTasks()` after it to move the tasks that would start earlier than their dependencies allow:

```ts
gantt.updateTask('design', { endDate: new Date('2024-01-20') })
scheduleTasks(gantt, taskStore, ['design']) // the ids of the moved tasks
```

- Tasks move to the first allowed working day and keep their duration. They only move later, so the gaps between them stay.
- Subtasks of a summary move together with it.
- Tasks that have already started and tasks with `pinned: true` stay where they are.
- If the dependencies make a circle, it throws a `GanttError` and moves nothing. Its message can be shown to the user. `addDependency()` already refuses direct circles, but one can still go through a summary.
- `scheduleTasks()` joins the last change of the dates in the history. Put other changes into the same `gantt.batch()`.

## Export

`toXlsx` and `toCsv` turn all tasks into a table with the dates, duration, deadline, progress and predecessors:

```tsx
const workbook = new Blob([toXlsx(gantt, taskStore)])
const text = toCsv(gantt, taskStore)
```

Pass custom properties as the last argument, and each of them gets a column:

```ts
toXlsx(gantt, taskStore, [{ id: 'cost', name: 'Cost', type: 'number', currency: 'USD', summary: 'sum' }])
```

In the Excel file, subtasks are grouped under their summary. CSV has a column with the level instead.

## Headless means full control

The core emits plain data and typed events — it makes no rendering assumptions. Bring any renderer:

```ts
for (const row of gantt.getLayout().visibleRows) {
  const task = gantt.getTaskAtRow(row.index)
  // paint the task at `row.y` yourself — DOM, canvas, SVG, WebGL…
}
```

## API overview

| Export | Purpose |
| --- | --- |
| `createGantt(options)` | Entry point; returns a `GanttController` |
| `GanttController` | Façade: CRUD, viewport, selection, zoom, events |
| `TaskStore` | Normalized task storage and hierarchy |
| `DependencyGraph` | Dependency storage and traversal |
| `TimelineCalculator` | Date ↔ pixel conversions |
| `LayoutEngine` / `VirtualizationController` | Row/column virtualization |
| `CriticalPathAnalyzer` | Critical path analysis |
| `EventEmitter` | Typed publish/subscribe |
| `bindHistory(controller)` | Undo/redo for controller changes: `back()`, `forward()` and `dispose()`. Changes made in `controller.batch(run)` are one step |
| `bindToHistory(controller, history)` | Same as `bindHistory`, but records into an existing history |
| `indentTasks(controller, taskStore, ids)`, `outdentTasks(…)` | Move tasks under the task above or one level up, and return the ids of the moved ones |
| `scheduleTasks(controller, taskStore, ids)` | Moves the tasks that start earlier than their dependencies allow, and returns the ids of the moved ones |
| `toXlsx(controller, taskStore, properties?)`, `toCsv(…)` | All tasks as a table: an Excel file as bytes, or CSV as text |
| `getPropertyValues(taskStore, property)` | Values of a custom property by the id of the task, with the sums of summaries |
| `createHistory()` | Standalone undo/redo stack: `push(action)`, `back()` and `forward()`. `createHistory<T>()` passes the `T` given to `back` and `forward` to the actions |
