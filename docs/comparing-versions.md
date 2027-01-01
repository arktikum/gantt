# Comparing two versions

Status: not started.

The contractor sends an updated plan with 500 tasks. What did they change? The gray bars of a [baseline](baseline.md) show
that dates moved, but they don't show deleted tasks, and the user has to scroll to find the changes. A list of changes
answers the question at once.

## How it works for the user

1. The user opens the new plan.
2. In the "Baseline" menu, they pick a saved baseline, or "Compare with file…" and choose the old plan.
3. Gray bars show the old dates, as now.
4. A "Changes" panel opens at the side:

```
Changes since "Contract"             12

Moved (8)
  Formwork              +3 days
  Concrete              +3 days
  Roof                  −1 day
  …
Added (2)
  Extra drainage
  …
Deleted (1)
  Temporary fence       was 3–7 Mar
Renamed (1)
  Paint → Paint and varnish
```

5. Clicking a change scrolls the chart to the task and selects it. Deleted tasks are only in the list, so the rows of the
   chart stay the same.

## How to build it

A version is the same thing as a baseline: a copy of the tasks. The gray bars, the menu and the columns don't change.

1. **"Changes" panel for saved baselines:** a function that compares two lists of tasks by id, and the panel that shows the
   result.
2. **"Compare with file…":** opens a file as a baseline.

## Limits

- **Only versions of the same plan.** Tasks are matched by id. If someone made the plan again from scratch, all its tasks
  look deleted and added.
- **No changed links.** A baseline doesn't store the links between tasks.
- **The open plan is always the newer version.** To compare two old versions, the user opens the newer one of them first.

## Compared to Microsoft Project

- **Microsoft Project** has it built in: "Compare Projects" on the Report tab. It takes two files and creates a separate
  report with the differences in tasks and resources, but not in assignments. Ours shows them inside of the user's own plan.
  See [Compare two versions of a project](https://support.microsoft.com/en-us/project/compare-two-versions-of-a-project).
- **Planner** has baselines and a history of task changes in paid plans. We found no comparing of two versions there.
