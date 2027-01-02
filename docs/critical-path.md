# Critical path of the whole project

Status: designed, not built yet.

**Priorities: speed and simple code.** Scrolling and dragging must not get slower. If a rule needs slow or complex code, we choose a simpler rule.

**Example:** "Foundation → Walls → Roof" ends on June 30, and "Order furniture → Deliver it" ends on March 10. The furniture can wait for months, but today both chains are red. In the new mode only the first one is.

## Two modes

- `criticalPath: { scope: 'project' | 'chain' }`, and `setCriticalPathScope()` to switch.
- **`project`, the new default:** a task is critical if its delay moves the end of the whole project. Microsoft Project does the same by default.
- **`chain`:** works as today, on the same code. Every chain of linked tasks has its own critical path.

## Rules of the `project` mode

- **Slack** is how much later a task can end without moving the end of the project. Critical means that slack isn't above `slackThreshold`.
- **Tasks without links** count too: the last task of the project is critical.
- **The end of the project** is the latest end of the top-level rows. Summaries already know their dates, so there is no loop over all tasks.
- **A linked summary moves as one block**, like in auto-scheduling. Its slack is the smallest slack of its subtasks.
- **Subtasks get the links of their summary:** if "Planning" is linked to "Design", the last task of "Planning" can be critical. Only FS and FF links are passed down, because SS and SF are about the start of the whole summary.
- **Summaries without links aren't marked**, same as today. Otherwise one visible top summary would need all its tasks on every move of the mouse.

## Steps

1. **`TaskStore`:** a method that returns the end of the project.
2. **New `ProjectTimeTree` in `calculations/`:** the latest dates of a task, from the tasks after it. Only visible tasks and the ones after them are calculated, and results are kept until the next change. Any change clears all of them.
3. **`postOrderTraversal`:** move it to `utils/` to share it, and read the children of a task once, not on every step. Big summaries are slow otherwise.
4. **`CriticalPathAnalyzer`:** takes the latest dates from `ProjectTimeTree` in the `project` mode. Earliest dates and `isDelayed` stay as they are. Tasks without links use their own dates.
5. **`GanttController`:** add `setCriticalPathScope()`. In the `project` mode, skip the rule that hides a single critical task at the end of a chain (`isCriticalTerminalTask`).
6. **Playground:** a button to switch the mode, next to "Hide critical path".
7. **Tests:** two separate chains, a task without links, linked summaries, switching modes, and the end of the project moving. Then the README and the roadmap.

## Speed to compare with

Measured before the change, in milliseconds (median), for one scroll step / one drag step:

- Sample, 10,000 tasks: 0.26 / 0.13
- Sample, 100,000 tasks: 0.31 / 0.15
- One chain of 10,000 tasks: 0.20 / 31
- Linked summaries with 50 tasks each, 10,000 tasks: 0.41 / 0.99
- The same with 100,000 tasks: 0.67 / 7.5

**The risk is dragging in plans with many linked summaries:** every drag step calculates all the summaries after the visible ones again. Measure it first. If it's slower, simplify the rule for summaries before adding any complex cache.

## Later

- A "Slack" column in the task list.
- Links of summaries in the `chain` mode.
