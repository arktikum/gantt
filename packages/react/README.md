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

`useGantt`, `useVisibleTasks`, `useViewport`, `useLayout`, `useSelection`, `useDrag`, `useConnectionDrag`, `useConnectionInteraction`, `useDependencyPaths`, `useDependencySelection`, `useTaskCreation`, `useTaskEditing`.
