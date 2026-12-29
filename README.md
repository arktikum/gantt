<div align="center">

# Arktikum Gantt

**A million tasks. Zero dependencies.**

Headless, zero-dependency Gantt chart engine with a composable React UI.


[![@arktikum/gantt-core](https://img.shields.io/npm/v/%40arktikum%2Fgantt-core?style=flat-square&label=%40arktikum%2Fgantt-core&color=6366f1)](https://www.npmjs.com/package/@arktikum/gantt-core)
[![@arktikum/gantt-react](https://img.shields.io/npm/v/%40arktikum%2Fgantt-react?style=flat-square&label=%40arktikum%2Fgantt-react&color=6366f1)](https://www.npmjs.com/package/@arktikum/gantt-react)
[![License: MIT](https://img.shields.io/badge/license-MIT-6366f1?style=flat-square)](./LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/arktikum/gantt?style=flat-square&color=6366f1)](https://github.com/arktikum/gantt)

![Gantt chart with a task list, dependencies and critical path](./docs/images/gantt-critical-dark.png)

</div>

---

## Why Arktikum Gantt

Most Gantt libraries are tied to a single framework, pull in heavy runtime dependencies, and degrade once the task list reaches a few thousand rows. Arktikum Gantt is built differently:

- **Headless core** — scheduling, hierarchy, dependencies, critical path and virtualization live in a framework-agnostic engine. Render it with React, Vue, Svelte, canvas, SVG or plain DOM.
- **Zero dependencies** — no runtime dependencies. The React package only peer-depends on `react`, `react-dom`, the core and `@arktikum/components-react`.
- **Performant by default** — virtualization means render cost is independent of data size. 1,000,000 tasks render the same number of rows as 1,000.
- **Ready-made UI** — the official React package is fully composable and themeable; swap any piece for your own.

## See it in action

<p>
  <a href="https://community.obsidian.md/plugins/arktikum"><img src="./docs/images/obsidian.png" alt="Obsidian" width="32" height="32" align="absmiddle"></a>
  <a href="https://community.obsidian.md/plugins/arktikum"><b>Arktikum for Obsidian</b></a> — turn your notes into a Gantt chart and Kanban board in one click.
</p>

<p>
  <a href="https://arktikum.github.io/gantt/"><img src="./docs/images/arktikum.svg" alt="Arktikum" width="32" height="32" align="absmiddle"></a>
  <a href="https://arktikum.github.io/gantt/"><b>Playground</b></a> — drag, zoom and link tasks right in your browser. No install needed.
</p>

## Packages

| Package | Description |
| --- | --- |
| [`@arktikum/gantt-core`](./packages/core) | Headless engine — no DOM, no framework. |
| [`@arktikum/gantt-react`](./packages/react) | Composable, themeable React components. |

## Features

- Task hierarchy: standard tasks, summary tasks and milestones
- All four dependency types (`FS`, `SS`, `FF`, `SF`) with lag/lead
- Critical path computation
- Collapse/expand, selection, editing and zoom
- Time scales from hours to years, plus working days and holidays
- Typed event emitter (`on` / `once`) for building custom UIs
- TypeScript-first, tree-shakeable ESM

## Quick start

```bash
pnpm add @arktikum/gantt-core @arktikum/gantt-react @arktikum/components-react
```

```tsx
import { createGantt, TaskStore } from '@arktikum/gantt-core'
import { Gantt } from '@arktikum/gantt-react'
import '@arktikum/components-react/styles.css'
import '@arktikum/gantt-react/styles.css'

const taskStore = new TaskStore()
const gantt = createGantt({
  taskStore,
  timeline: { startDate: new Date('2024-01-01'), endDate: new Date('2024-06-30') },
})

gantt.addTasks([
  { id: 't1', name: 'Design', startDate: '2024-01-01', endDate: '2024-01-15', progress: 100 },
  { id: 't2', name: 'Build', startDate: '2024-01-15', endDate: '2024-02-20', progress: 40 },
  { id: 'm1', name: 'Launch', type: 'milestone', startDate: '2024-02-21' },
])
gantt.addDependencies([{ predecessorId: 't1', successorId: 't2' }])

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

## Documentation

- [`@arktikum/gantt-core`](./packages/core/README.md) — the headless engine
- [`@arktikum/gantt-react`](./packages/react/README.md) — the React UI

