# Critical path of the whole project

Status: built.

**Priorities: speed and simple code.** Scrolling and dragging must not get slower. If a rule needs slow or complex code, we choose a simpler rule.

**Example:** "Foundation → Walls → Roof" ends on June 30, and "Order furniture → Deliver it" ends on March 10. The furniture can wait for months, so only the first chain is critical.

## Two modes

- `criticalPath: { scope: 'project' | 'chain' }`, and `setCriticalPathScope()` to switch.
- **`project`, the default:** a task is critical if its delay moves the end of the whole project. Microsoft Project does the same by default.
- **`chain`:** every chain of linked tasks has its own critical path.

## Rules of the `project` mode

- **Slack** is how much later a task can end without moving the end of the project. Critical means that slack isn't above `slackThreshold`.
- **A deadline limits the slack:** if a task ends on March 1 and its deadline is March 3, its slack is at most 2 days. The deadline of a summary limits all its subtasks. Microsoft Project limits the slack of a task by its deadline too.
- **Tasks without links** count too: the last task of the project is critical.
- **The end of the project** is the latest end of the top-level rows. Summaries already know their dates, so there is no loop over all tasks.
- **A linked summary moves as one block**, like in auto-scheduling. Its slack is the smallest slack of its subtasks.
- **Subtasks get the links of their summary:** if "Planning" is linked to "Design", the last task of "Planning" can be critical. Only FS and FF links are passed down, because SS and SF are about the start of the whole summary.
- **Summaries without links aren't marked.** Otherwise one visible top summary would need all its tasks on every move of the mouse.

## Slack column

The task list has a "Slack" column, hidden by default. It shows how many working days later a task can end, and a negative number if the task is already too late. In the `chain` mode, the slack is within the chain of the task. The column is empty while the critical path is hidden, and for summaries without links.

## Speed

Results are kept until something changes, so scrolling doesn't calculate them again. Moving a task can't change the tasks after it, so only the task itself and the ones calculated after it are dropped (`ProjectTimeTree.clearDates`). Changes of links and groups drop everything.

In milliseconds (median), before the change and now in the `project` mode:

| Plan                                      | Scroll step | Drag step   |
| ----------------------------------------- | ----------- | ----------- |
| Sample, 10,000 tasks                      | 0.26 → 0.24 | 0.15 → 0.15 |
| Sample, 100,000 tasks                     | 0.28 → 0.24 | 0.16 → 0.18 |
| One chain of 10,000 tasks                 | 0.18 → 0.17 | 28.6 → 13.9 |
| Linked summaries, 10,000 tasks            | 0.38 → 0.24 | 0.92 → 0.56 |
| Linked summaries, 100,000 tasks           | 0.64 → 0.41 | 6.7 → 3.3   |

**Slower only once:** opening a plan with 100,000 tasks in linked summaries takes about 0.2 seconds longer.

## Later

- Links of summaries and deadlines in the `chain` mode.
