# @arktikum/gantt-react

**Composable, themeable React components for `@arktikum/gantt-core`.**

[![npm](https://img.shields.io/npm/v/%40arktikum%2Fgantt-react?style=flat-square&color=6366f1)](https://www.npmjs.com/package/@arktikum/gantt-react)
[![License: MIT](https://img.shields.io/badge/license-MIT-6366f1?style=flat-square)](./LICENSE)

The default UI for Arktikum Gantt. Every piece — toolbar, task list, grid, bars, dependencies — is a standalone, swappable component. Restyle anything with CSS variables, or replace parts with your own components.

## Install

`react` and `react-dom` (≥18), `@arktikum/gantt-core` and `@arktikum/components-react` are peer dependencies.

```bash
pnpm add @arktikum/gantt-core @arktikum/gantt-react @arktikum/components-react
```

## Quick start

```tsx
import { createGantt, TaskStore } from '@arktikum/gantt-core'
import { Gantt } from '@arktikum/gantt-react'
import '@arktikum/components-react/styles.css'
import '@arktikum/gantt-react/styles.css'

const taskStore = new TaskStore()
const gantt = createGantt({ taskStore })

gantt.addTasks([
  { id: 't1', name: 'Design', startDate: '2024-01-01', endDate: '2024-01-15' },
  { id: 't2', name: 'Build', startDate: '2024-01-15', endDate: '2024-02-20' },
])

export function App() {
  return (
    <Gantt controller={gantt} taskStore={taskStore}>
      <Gantt.Toolbar />
      <Gantt.Container>
        <Gantt.TaskList />
        <Gantt.Chart>
          <Gantt.TimelineHeader />
          <Gantt.ScrollContainer>
            <Gantt.Grid />
            <Gantt.TaskBars />
            <Gantt.Dependencies />
          </Gantt.ScrollContainer>
        </Gantt.Chart>
      </Gantt.Container>
    </Gantt>
  )
}
```

## Composable by design

`<Gantt>` is a context provider; its children are slotted components you arrange however you like. Omit the toolbar, split the task list, insert your own header — the layout is yours.

Slotted components: `Gantt.Toolbar`, `Gantt.Container`, `Gantt.TaskList`, `Gantt.Chart`, `Gantt.TimelineHeader`, `Gantt.ScrollContainer`, `Gantt.Grid`, `Gantt.Baseline`, `Gantt.TaskBars`, `Gantt.Deadlines`, `Gantt.Dependencies`.

### Task list columns

The task list shows only the names by default. Pass `columns` to add `'start'`, `'end'`, `'duration'`, `'deadline'`, `'slack'`, `'progress'` and `'predecessors'` in any order:

```tsx
<Gantt.TaskList columns={['start', 'end', 'duration', 'progress']} />
```

Pass `onColumnsChange` too, and the header gets a menu where the user shows and hides the columns:

```tsx
const [columns, setColumns] = useState<TaskListColumn[]>(['start', 'end'])

<Gantt.TaskList columns={columns} onColumnsChange={setColumns} />
```

`dateFormat` changes how the dates look, and `onDateFormatChange` adds a menu for it to the header:

- `'short'` is like Jan 5. It's the default
- `'numeric'` is like 01/05/2024
- `'dateTime'` is like 01/05/2024, 02:20 PM. The time is also edited in the list. A whole day is shown without a time

Pass `filter` and `onFilterChange`, and the header gets a menu where the user filters tasks by `categories` and text or enum `properties`, or shows only the ones that are critical, not finished, in the next 1, 2 or 3 weeks, late or miss their deadline:

```tsx
const [filter, setFilter] = useState<TaskFilter>({})

<Gantt.TaskList filter={filter} onFilterChange={setFilter} />
```

The next weeks start today and also include earlier tasks that aren't done.

Tasks are checked when `filter` changes, so an edited task stays visible. Rows can't be moved while a filter is on. Set `filter` to `{}` when you load another plan.

`'end'` is the last day of a task: a task until January 6 at 00:00 UTC ends on January 5. `'duration'` is in working days, which `timeline.workingDays` and `timeline.holidays` define. `'progress'` is red for a late task: the work until yesterday isn't done. For example, a task from Monday to Friday is late on Thursday if it's below 60%.

`'slack'` is how many working days later a task can end without moving the end of the project or missing a deadline. If `criticalPath.scope` is `'chain'`, only the end of its chain counts. It's negative if the task is already too late. It's empty while the critical path is disabled, and for groups without links.

`'predecessors'` shows the links to the tasks before, by their row numbers, which also appear at the left side of the list:

- `3` starts after row 3 ends
- `3, 5` has two predecessors
- `3SS` starts together with row 3. `FF` and `SF` work too
- `3FS+2 days` starts 2 days after row 3 ends, and `3FS-1 day` starts 1 day before that. A part of a day needs a dot, like `3FS+1.5 days`

### Grouping

`useGrouping` shows the tasks in groups by their status or by a text or enum property, like one group for each department:

```tsx
const [groupBy, setGroupBy] = useState<TaskGrouping | null>(null)
const shown = useGrouping(gantt, taskStore, groupBy, { categories, properties })

<Gantt controller={shown.controller} taskStore={shown.taskStore} editable={groupBy === null}>
  ...
  <Gantt.TaskList
    filter={filter}
    onFilterChange={setFilter}
    groupBy={groupBy}
    onGroupByChange={setGroupBy}
  />
```

`onGroupByChange` adds "Group by" to the menu of the filter. `'status'` needs `categories`, and a property is `'property:department'`. The groups are in the order of `categories` or of the `options` of an enum property, and by name for a text property.

The groups are a copy of the plan, and changes in the copy would be lost, so turn editing off as above. The copy is created again when the plan changes. It has no critical path and no slack. Use `shown.controller` for the zoom and other buttons around the chart, and the original `gantt` for saving, export and undo.

### Custom properties

Tasks can have their own properties, like a cost or a department. The values are in `properties` of a task:

```tsx
const properties: ITaskProperty[] = [
  { id: 'cost', name: 'Cost', type: 'number', currency: 'USD', summary: 'sum' },
  { id: 'department', name: 'Department', type: 'text' },
  { id: 'trade', name: 'Trade', type: 'enum', options: ['Concrete', 'Electrical', 'Plumbing'] },
]

gantt.addTask({ name: 'Pour concrete', properties: { cost: 30000, department: 'Construction' } })

<Gantt.TaskList properties={properties} columns={['start', 'end', 'property:cost']} />
```

They appear in the menu of the columns and in the task editor. An `'enum'` property is chosen from its `options`. A renamed or deleted option stays in the tasks that have it. With `summary: 'sum'`, a summary shows the sum of its subtasks, and its own value can't be edited. Create the array once, outside of the component, because a new one makes the list calculate all sums again.

With `onPropertiesChange`, the user adds, edits and deletes properties too, if the Gantt is `editable`. Keep them in a state then:

```tsx
<Gantt.TaskList
  properties={properties}
  onPropertiesChange={setProperties}
  columns={columns}
  onColumnsChange={setColumns}
/>
```

The menu of the columns gets an item that opens the dialog, and a new property gets a column at once. A text property can be turned into a choice, which starts with the values that the tasks have, and back. Deleting a property keeps its values in the tasks, and undo doesn't cover changes of properties.

### Editing

`editable` sets what the user can change:

- `'chart'`, the default: everything on the chart, like moving and linking tasks, and dragging rows in the task list
- `true`: also everything in the task list, with menus and shortcuts
- `false`: nothing. The user can still select, collapse and filter tasks

`true` adds a menu to the header of the task list that creates a task, a milestone or a summary around the selected tasks, and a menu to the rows, where the user opens a task editor below the list, indents, outdents, moves or removes the task with its subtasks:

```tsx
<Gantt controller={gantt} taskStore={taskStore} editable>
```

It also turns on the shortcuts, which work while the focus is inside the Gantt:

- `Alt+Shift+Right` and `Alt+Shift+Left` indent and outdent the selected tasks
- `Alt+Shift+Up` and `Alt+Shift+Down` move the selected tasks within their group
- `Delete` or `Backspace` removes the selected tasks or the selected link

The name and the columns are also edited in the list itself, by a double click or with the keyboard:

- the arrows move between the tasks and the columns
- `Enter` or `F2` edits the value, and `Enter` saves it. After a value in a column, the next task becomes active
- `Enter` in the last row also adds a new task below, and `Escape` removes it again while it has no name
- `Tab` and `Shift+Tab` save the value and edit the next or the previous one in the row
- `Escape` cancels

A new start moves the task and keeps its working days. A new end changes its duration, and a new duration changes its end. The dates, the duration and the progress of a summary can't be edited, because they come from its subtasks. Long subtasks count more for the progress. A milestone has only a start and predecessors.

Wrong predecessors, like a missing row or tasks that are linked in a circle, aren't saved: the input stays open and shows what is wrong.

### Auto-scheduling

With `autoScheduling`, a changed task also moves the tasks after it, but only if they would start earlier than their links allow. It works for dragging, for the dates and the duration in the list and in the task editor, and for new links:

```tsx
<Gantt controller={gantt} taskStore={taskStore} editable autoScheduling={autoScheduling}>
```

Tasks with a progress above 0% don't move. The user can also turn on "Keep in place" in the menu of a task, which sets `pinned`. Such a task gets a red outline when it starts too early. Turning `autoScheduling` on doesn't move anything until the next change.

If the links make a circle through a summary, the change itself is saved, but no other tasks move and the user sees an error.

### Deadlines

`Gantt.Deadlines` marks the deadlines of the tasks. Put it after the task bars, so that a missed deadline is above its bar:

```tsx
<Gantt.ScrollContainer>
  <Gantt.Grid />
  <Gantt.TaskBars />
  <Gantt.Deadlines />
</Gantt.ScrollContainer>
```

The user sets a deadline in the task editor or in the `'deadline'` column. It's red when the task ends later.

### Baseline

`Gantt.Baseline` shows the saved dates of a plan as thin bars under the task bars. Save a copy of the tasks, and load it into another `TaskStore`:

```tsx
const savedTasks = taskStore.getAll().map(toTaskInput)

const baselineStore = new TaskStore()
baselineStore.addMany(savedTasks)
```

Then put the layer between the grid and the task bars:

```tsx
<Gantt.Grid />
<Gantt.Baseline taskStore={baselineStore} />
<Gantt.TaskBars />
```

Pass it to the task list too, for the columns `'baselineStart'`, `'baselineEnd'` and `'delay'`. They are hidden while there is no `baselineStore`, so they can always be in `columns`. The delay is in working days and red when the task ends later than it was saved:

```tsx
<Gantt.TaskList columns={columns} onColumnsChange={setColumns} baselineStore={baselineStore} />
```

Custom properties with a `currency` get two more columns: `'baselineProperty:cost'` is the saved amount, and `'overBudget:cost'` is how much more the task costs now.

The tasks are found by id, so the ids have to stay the same. The timeline has to include the saved dates.

### Print and PDF

`printGantt` opens the print window of the browser, where the user can also save a PDF. It prints the visible tasks, so collapsed groups and the filter have an effect:

```tsx
await printGantt(gantt, taskStore, { title: 'Office building', paper: 'A3', taskList: { categories, columns } })
```

The columns of the timeline are chosen so that all dates fit the page. Pass the same `taskList` props as on the screen, and `layers` if the chart has more than the grid, the bars and the links. `countPrintPages(gantt, taskStore, { paper, orientation })` returns the number of pages.

### Custom chart layers

Content inside `Gantt.ScrollContainer` scrolls natively. Position elements in chart coordinates and subtract `useContentOffset()`, which is only non-zero along an axis too long for native scrolling, where the content is pinned to the viewport:

```tsx
function DeadlineMarker({ date }: { date: Date }) {
  const { offsetX } = useContentOffset()
  const x = useGantt().getTimeline().dateToPixel(date)

  return <div style={{ position: 'absolute', top: 0, bottom: 0, left: x - offsetX, width: 2, background: 'red' }} />
}
```

## Snapping

By default a dragged bar can stop at any time of day. Set `snapTo` to `'hour'` or `'day'` to snap it to whole UTC hours or days in every time scale:

```tsx
const gantt = createGantt({ taskStore, timeline: { unit: 'day', snapTo: 'day' } })
```

## Theming

Styles are driven by CSS custom properties scoped to `.evg-gantt`. Override them to rebrand, or flip on the built-in dark theme with `data-theme="dark"`:

```tsx
<div data-theme="dark">
  <Gantt controller={gantt} taskStore={taskStore}>…</Gantt>
</div>
```

The background, borders, grid lines and selection border default to the `--ark-*` colors of `@arktikum/components-react`, so its `styles.css` has to be imported too.

```css
.evg-gantt {
  --gantt-bar-bg: #0ea5e9;
  --gantt-bar-critical: #ef4444;
  --gantt-selection-border: #0284c7;
  --gantt-font-family: 'Inter', sans-serif;
}
```

## Hooks

Low-level hooks are exported for building custom interactions:

`useGantt`, `useVisibleTasks`, `useViewport`, `useLayout`, `useContentOffset`, `useSelection`, `useDrag`, `useConnectionDrag`, `useConnectionInteraction`, `useDependencyPaths`, `useDependencySelection`, `useTaskCreation`, `useTaskEditing`.
