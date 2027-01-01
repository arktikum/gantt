# Slow auto-scheduling

Status: not fixed. Only very large summaries with many links are affected.

"Floor 1" is a summary with 10,000 subtasks, and 1,000 tasks start after it. The user moves one subtask, and the page
freezes for about 0.7 seconds.

Only the edit itself is slow. Scrolling isn't affected, and nothing is slow while `autoScheduling` is off.

## How slow

Time of one `scheduleTasks()` call:

| Subtasks | Links from the summary | A subtask changes | The summary changes |
| -------- | ---------------------- | ----------------- | ------------------- |
| 1,000    | 10                     | 1 ms              | 4 ms                |
| 1,000    | 100                    | 8 ms              | 21 ms               |
| 10,000   | 100                    | 69 ms             | 155 ms              |
| 10,000   | 1,000                  | 700 ms            | 1,500 ms            |

Long chains without a big summary are fast: 1,000 linked tasks take 6 ms.

## Why

The same work is repeated, so the time grows with subtasks × links:

- **Dates of the summary.** They come from all its subtasks, and they are calculated again for every link.
- **Links of the summary.** Every subtask goes through all of them again.

## How to fix

Both changes are in `packages/core/src/scheduling/scheduling.ts`:

1. **Remember the dates of a summary** in `getNewDates()`. This is safe, because its subtasks get their new dates before
   the tasks after the summary are checked. It's a few lines.
2. **Go through the links of a summary once** in `getSchedulingOrder()`. Add an "end of the summary" step that comes after
   all its subtasks and before the tasks after it. Just skipping the links after the first subtask is wrong: a task after
   the summary could then be checked before all the subtasks are ready.

Results of a quick try with 10,000 subtasks and 1,000 links:

| Version         | A subtask changes | The summary changes |
| --------------- | ----------------- | ------------------- |
| Now             | 700 ms            | 1,500 ms            |
| Only 1          | 57 ms             | 870 ms              |
| Both 1 and 2    | 47 ms             | 66 ms               |

The first change is enough for most edits, because users mostly change subtasks.
