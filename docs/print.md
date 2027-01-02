# Print and PDF

Status: implemented, with a dialog in the playground.

**Priorities: speed and simple code.** No new dependencies, and the controller and `TaskStore` don't change.

## Example

The plan has 100 tasks and takes 9 months. The user clicks "Print", and chooses A4 and landscape. The result has 5 pages:

- Every page has 24 tasks, with the list on the left and the chart on the right.
- The header with the dates is on every page.
- All months fit the width of the page, so nobody has to glue pages together.
- A link to a task on the next page continues there.

## What the user does

1. Clicks "Print". A small dialog opens.
2. Chooses the settings and sees how many pages it makes.
3. Clicks "Print" in the dialog. The print window of the browser opens, with a preview.
4. Chooses a printer, or "Save as PDF".

So print and PDF are one feature. The browser makes the PDF, where the text is sharp at any zoom and can be searched.

## Settings

| Setting     | Values                     | Default    |
| ----------- | -------------------------- | ---------- |
| Paper       | A4, A3, A1, Letter         | A4         |
| Orientation | Landscape, portrait        | Landscape  |
| Dates       | Whole plan, or from and to | Whole plan |

A1 is for the wall on a construction site.

## What is printed

- **The same as on the screen:** the same columns, filters, groups and collapsed tasks. For example, "Next 2 weeks" grouped by trade is a page for every crew leader.
- **Always in light colors,** because a dark page wastes ink.
- **The scale is chosen automatically:** days, weeks, months or quarters, so that the dates fit the page.
- **Rows are never cut** between two pages.
- **Names are shown in full.** On paper, nobody can make the list wider or hover over a name.
- **At the bottom:** the name of the plan, the day of printing, and "Page 1 of 4".

## How it works

The chart on the screen draws only the visible rows, so the page itself can't be printed.

Instead, every printed page is a small `<Gantt>` with its own controller. All of them use the same `TaskStore`, and each one is "scrolled" to its own rows:

- page 1 shows rows 1–24
- page 2 shows rows 25–48

The list, the bars, the links and the header are the same components as on the screen. `editable={false}` turns off all changes.

The pages are in a hidden `<iframe>`, so the dark theme and the layout of the app have no effect on them. Before printing, they are replaced with a static copy where the rows are moved instead of scrolled, because Firefox loses the scroll positions and would print empty pages.

## Code

- **React:** `printGantt(controller, taskStore, options)` creates the pages, opens the print window and removes the pages after it. `countPrintPages` is for the dialog. Both are in `src/print`.
- **Playground:** the button and the dialog. Later, they can move to the React package.

## Speed

Measured in Chrome with A4 and the critical path, until the print window opens:

| Tasks  | Pages | Time  |
| ------ | ----- | ----- |
| 1,000  | 34    | 0.4 s |
| 10,000 | 320   | 4.6 s |

The browser needs more time for its preview. The dialog shows the number of pages, and the user can collapse groups or set a filter first.

## Checked

- **Chrome:** A4, A3 and A1, both orientations, dark theme, groups, chosen dates.
- **Firefox:** A4 landscape. Without the print window, it used its own default paper, so the user may have to choose the paper there.
- **Not checked:** Safari, and Obsidian, where the print window may have no preview and no "Save as PDF".

## Limits

- With chosen dates, tasks outside of them are still in the list, with an empty row.
- A very long name after one of the last bars can be cut off. It is in full in the list, unless the list would take more than 60% of the page.

## Later

- The name of the group again at the top of a page, if the group started on the page before.
- A legend, and the logo of the company.
- Wide plans on several pages side by side. Microsoft Project can do it, with "Fit to 2 pages wide".
