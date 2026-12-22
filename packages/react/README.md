# @arktikum/gantt-react

**Composable, themeable React components for `@arktikum/gantt-core`.**

[![npm](https://img.shields.io/npm/v/%40arktikum%2Fgantt-react?style=flat-square&color=6366f1)](https://www.npmjs.com/package/@arktikum/gantt-react)
[![License: MIT](https://img.shields.io/badge/license-MIT-6366f1?style=flat-square)](./LICENSE)

The default UI for Arktikum Gantt. Every piece — toolbar, task list, grid, bars, dependencies — is a standalone, swappable component. Restyle anything with CSS variables, or replace parts with your own components.

## Install

`react` and `react-dom` (≥18) and `@arktikum/gantt-core` are peer dependencies.

```bash
pnpm add @arktikum/gantt-core @arktikum/gantt-react
```

## Quick start

```tsx
import { createGantt, TaskStore } from '@arktikum/gantt-core'
import { Gantt } from '@arktikum/gantt-react'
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

Slotted components: `Gantt.Toolbar`, `Gantt.Container`, `Gantt.TaskList`, `Gantt.Chart`, `Gantt.TimelineHeader`, `Gantt.ScrollContainer`, `Gantt.Grid`, `Gantt.TaskBars`, `Gantt.Dependencies`.

### Custom chart layers

Content inside `Gantt.ScrollContainer` scrolls natively along the X axis and is pinned to the viewport along the Y axis. Position elements with `useContentOffset()`, which accounts for both:

```tsx
function DeadlineMarker({ date }: { date: Date }) {
  const { offsetX } = useContentOffset()
  const x = useGantt().getTimeline().dateToPixel(date)

  return <div style={{ position: 'absolute', top: 0, bottom: 0, left: x - offsetX, width: 2, background: 'red' }} />
}
```

> **Breaking change:** layers used to be pinned on both axes. If a custom layer subtracts `viewport.x * layout.scaleX`, replace it with `offsetX`, otherwise the scroll is applied twice. A custom `ScrollContainer` must let its content scroll along the X axis. `renderTaskBar` and `renderLine` code that subtracts the `offsetX` / `offsetY` props needs no changes.

## Theming

Styles are driven by CSS custom properties scoped to `.evg-gantt`. Override them to rebrand, or flip on the built-in dark theme with `data-theme="dark"`:

```tsx
<div data-theme="dark">
  <Gantt controller={gantt} taskStore={taskStore}>…</Gantt>
</div>
```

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
