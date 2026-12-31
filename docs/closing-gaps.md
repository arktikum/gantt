# Closing gaps

Status: not implemented. The behaviour is the same as in Microsoft Project.

"Pour concrete" starts right after "Formwork". The user drags "Formwork" 2 days to the left.

- **Now:** "Pour concrete" stays, and there is a gap of 2 days.
- **With this option:** "Pour concrete" also moves 2 days to the left, and there is no gap.

The option is a new prop, `closeGaps`. It is off by default and works together with `autoScheduling`.

## Gaps that the user made

The user drags "Pour concrete" to March 10, because the concrete arrives on that day.

The task remembers this date and never starts before it:

- "Formwork" ends earlier: "Pour concrete" stays on March 10.
- "Formwork" ends on March 12: "Pour concrete" moves to March 13.
- "Formwork" ends earlier again: "Pour concrete" returns to March 10, not further.

Microsoft Project calls this "Start No Earlier Than". A typed start date works the same way. The user can remove the date,
and then the task follows its links again.

## Rules

- A task without such a date starts as early as its links allow.
- A wait that is always needed, like drying, is a lag on the link. It stays.
- Tasks with "Keep in place" don't move. In Microsoft Project, these are manually scheduled tasks.
- Tasks that have already started don't move.
- One undo brings everything back.

## Code

- Tasks need a new field for the date, for example `startNoEarlierThan`. Dragging and typing a start set it.
- `scheduleTasks()` has to move tasks earlier too, but not before this date.
- The edit panel needs a way to see and remove the date.
- `ms-project-file` already reads this date from Microsoft Project files, so the import can use it.
