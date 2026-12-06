# @arktikum/gantt-obsidian

Obsidian plugin that renders Gantt charts for your vault using
[`@arktikum/gantt-react`](../react/README.md) and [`@arktikum/gantt-core`](../core/README.md).

## How it works

- **Folders are projects/summaries.** Every folder shows up as a summary task.
- **Markdown files are tasks.** Each `.md` file inside a folder becomes a task
  (or milestone), configured by its YAML frontmatter — the same "skill style"
  header used by AI skills.
- **Project marker files.** A `.gantt` file opens the Gantt chart for its
  containing folder directly in the native file explorer, exactly like
  Canvas (`.canvas`) or Excalidraw files.

## Project marker files

Create a `.gantt` file in a project folder (or use the **Create Gantt project
file** command). It opens the Gantt chart for that folder.

```yaml
---
folder: Projects/2025   # optional; defaults to the marker file's folder
zoom: 60               # optional; pixels per unit
unit: week             # optional; hour/day/week/month/quarter/year
---
```

`folder` is a vault-relative path. Omit it to render the folder containing the
marker file. `zoom` and `unit` are persisted automatically when you change them
from the view's top toolbar (the zoom buttons and the scale dropdown).

## Task frontmatter

```markdown
---
name: Design system
start: 2024-01-01
end: 2024-01-15
progress: 40
depends:
  - Research
---

# Design system

Notes about the task…
```

| Key | Description |
| --- | --- |
| `name` | Task name (defaults to the file name) |
| `start` | Start date: `YYYY-MM-DD`, `today`, or relative (`+7d`, `-2w`, `+1m`) |
| `end` | End date (omit for a milestone) |
| `progress` | `0`–`100` |
| `type` | `task`, `milestone`, or `summary` (defaults: `milestone` when only `start` is set) |
| `depends` / `dependencies` | Task names (or file names) this task depends on; an optional `[TYPE]` suffix sets the type, e.g. `Research [SS]` |

## Editing in the chart

Changes made directly in the Gantt chart are written back:

- **Drag a task bar** to change its dates → updates `start` / `end` in the task's frontmatter.
- **Draw a dependency** between two bars → written to the successor's `depends` with an optional `[TYPE]` suffix.
- **Delete a dependency** (select its line and press Delete/Backspace) → removed from the successor's `depends`.
- **Zoom / scale** (top toolbar of a `.gantt` file view) → written to the `.gantt` file's `zoom` / `unit`.

Only markdown file tasks are writable; folder summaries are derived from their
contents.

## Commands & settings

- **Create Gantt project file** — creates a `.gantt` marker file in the current folder.
- Settings: default time unit, zoom, row height and task-list width.

## Development

```bash
cd packages/obsidian
pnpm install
pnpm build:pckg   # emits dist/main.js, dist/styles.css, dist/manifest.json
pnpm dev:pckg     # watch build
pnpm check        # type-check
pnpm lint         # lint + fix
```

Copy `dist/` (or symlink it) into `<vault>/.obsidian/plugins/arktikum-gantt/` to load the
plugin during development.
