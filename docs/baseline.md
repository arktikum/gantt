# Baseline

Status: the gray bars and the columns work, and the playground can save, choose, delete and import
baselines. Renaming and saving to disk are missing.

The owner approves the plan, and the user saves it as a baseline named "Contract". Two weeks later "Formwork" takes
3 days longer. A thin gray bar under each task still shows the approved dates, so everyone sees what is late.

## How it works for the user

1. **Save:** the user enters a name, and the dates of all tasks are saved. The plan doesn't change.
2. **Work as usual:** the gray bars never move, also not with dragging or auto-scheduling.
3. **Choose:** a menu shows one of the saved baselines, or none. There can be any number of them.
4. **See the numbers:** new columns in the list, "Baseline start", "Baseline end" and "Delay". The delay is the current end
   minus the saved end, in working days, like `+3 days`. It is red when the task is late.
5. **See the money:** if the tasks have a cost, the columns "Baseline cost" and "Cost over budget" compare it too.
6. **Rename or delete** a baseline. Deleting asks first, because undo doesn't bring it back.

Special cases:

- A new task has no gray bar and an empty delay.
- A deleted task isn't shown, but the baseline still has it.
- A milestone gets a gray diamond.
- A summary shows its own saved dates, so the delay of the whole phase is visible.

## How to build it

A baseline is a copy of the tasks. `GanttController` and the task types don't change:

```ts
interface Baseline {
  id: string
  name: string
  createdAt: Date
  tasks: ITaskInput[]
}
```

- **Copy:** `taskStore.getAll().map(toTaskInput)`.
- **Dates:** load the tasks into a second `TaskStore`. It gives the dates by id, also for summaries.
- **Chart:** the layer `Gantt.Baseline`. For each visible row of the current plan, it finds the same task by id and draws
  a 4px bar in the free space below the task bar. It must not use the rows of the baseline: they no longer match after a
  task is added or moved.
- **List:** `Gantt.TaskList` gets the same store as `baselineStore`, and its columns find the saved dates by id too.
- **Timeline:** it has to be long enough for the saved dates, or they are cut off.
- **Storage:** the app keeps the list of baselines and saves it with the plan. The ids of the tasks must stay the same after
  loading.

Baselines are outside of the plan, so saving or deleting one isn't an undo step.

## Compared to Microsoft Project

The same: several baselines, a second bar under the task, a menu to choose one, and the delay.

Different:

- Microsoft Project has up to 11 baselines with fixed names, and stores them in fields of each task.
- Its delay always uses the main baseline. Ours uses the one that is shown.
- It also saves work, which we don't have yet.

## Later

- **Save only selected tasks** into an existing baseline, for example new work that was approved after the contract.
- **Show deleted tasks.**
- **Compare two versions** of a plan with the same gray bars. See [comparing two versions](comparing-versions.md).
