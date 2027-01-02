# Grouping

Status: done.

**Priorities: speed and simple code.** The controller and `TaskStore` don't change.

## Example

The plan is sorted by phase. Every task has a text field "Floor".

```
Walls
  Build walls, floor 1
  Build walls, floor 2
Electrical work
  Cables, floor 1
  Cables, floor 2
```

The user chooses "Group by: Floor":

```
Floor 1
  Build walls, floor 1
  Cables, floor 1
Floor 2
  Build walls, floor 2
  Cables, floor 2
```

## How it works

Grouping builds a second plan, only for viewing:

1. Take the tasks and the milestones of the plan, without its summaries.
2. Put them into a new `TaskStore`, where "Floor 1" and "Floor 2" are ordinary summaries.
3. Create a new controller for it, and give both to the same `<Gantt>`.

The dates, the progress, the bars and the collapsing of groups work without new code, because groups are normal summaries.

"Group by: None" throws the second plan away. The real plan was never touched, so its undo history is still there.

## What the user sees

- **Menu:** "Group by" in the filter menu, with "None", "Status" and all text and enum properties. Only one can be chosen.
- **Order:** statuses and enum properties in the order of their list, and text by name, so "Floor 2" is before "Floor 10". Tasks inside a group keep the order of the plan.
- **Tasks without a value** are in the last group, "No value".
- **The dates on the screen stay** when grouping is turned on or off.
- **Nothing can be edited** while the plan is grouped.
- **The critical path and the slack are hidden.** The links between phases are missing in the second plan, so they could be wrong.
- **Row numbers are different**, because the order is different.

## Code

- **Core:** a function `groupTasks(taskStore, getGroup, order)`, which returns the new `TaskStore`. `getGroup` returns the name of the group for a task, so grouping by a field and by status work the same way.
- **React:** a hook `useGrouping(controller, taskStore, groupBy, { categories, properties })`, which returns the controller and the store to show. It also copies the links between tasks. It builds them again when the real plan changes.
- **React:** `groupBy` and `onGroupByChange` of the task list, like `filter` and `onFilterChange`.
- **React:** `editable={false}` turns off all changes. By default, `editable` is `'chart'`: the user can change tasks on the chart, but not in the list.

## Speed

Grouping 10,000 tasks takes 13 ms, and 100,000 take 117 ms. It happens once, when the user chooses the field. Then scrolling is the same as in a normal plan.

## Steps

1. `groupTasks` in core, with tests.
2. `editable={false}`, which turns off all changes.
3. The hook and the "Group by" menu.
4. Enum properties, with a fixed list of options. Otherwise "Electrical" and "electrical" are two groups.

## Later

- The phase of a task in a tooltip, because two tasks in a group can have the same name.
- Editing while the plan is grouped.
- Two levels, like floor and then trade.
