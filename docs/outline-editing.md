# Outline editing

The outline is the tree of tasks in the list on the left. Outline editing means building and changing this tree in the
chart itself.

## Why

Large plans are hard to read as a flat list, so people group tasks. A construction plan is usually grouped by phase, then
by floor, and can have hundreds of rows:

```
▾ Structure                 summary (phase)
    ▾ Floor 1               summary (floor)
        Formwork
        Pour concrete
        ◆ Floor 1 inspected milestone
    ▾ Floor 2
        Formwork
        Pour concrete
▸ Electrical                collapsed summary
```

A summary shows when the whole phase starts and ends, and can be collapsed to hide the details. Other teams group their
tasks the same way, for example by release, department or client.

## What users can do in Microsoft Project

| Action                   | Result                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------- |
| **Indent** a task        | It moves under the task above, which becomes its summary. Shortcut: `Alt+Shift+Right` |
| **Outdent** a task       | It moves one level up, out of its summary. Shortcut: `Alt+Shift+Left`                 |
| **Insert a summary**     | A new group is added. If tasks are selected, they move into it                        |
| **Insert a milestone**   | A point in time without a duration is added, like "Floor 1 inspected"                 |
| **Change the task type** | A normal task becomes a milestone, or the other way around                            |

Indent is the main one. People type a list of tasks first, and then select several rows and indent them to make groups.

For example, these are three normal tasks:

```
Floor 1
Formwork
Pour concrete
```

After the last two are selected and indented, "Floor 1" is a summary, and its dates come from them:

```
▾ Floor 1
    Formwork
    Pour concrete
```

## In Arktikum Gantt now

What works:

- Showing a tree of any depth, if it comes from the data.
- Collapsing and expanding summaries.
- Indent and outdent of the selected tasks, in the row menu or with `Alt+Shift+Right` and `Alt+Shift+Left`.
- Adding a milestone or a summary. If tasks are selected, they move into the new summary.
- Switching a task between a normal one and a milestone in the edit panel.
- Dragging a task to another place in the list, also next to the tasks of another group.

What is missing:

- Dropping a task into an empty summary, because it can only be dropped before or after another task.

So a plan can be built from scratch, and tasks get into an empty summary only with an indent.

## Not a part of it

Editing the duration, dates and predecessors in columns next to the name is a separate feature, the task table.
