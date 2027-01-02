# Roadmap

What Arktikum Gantt doesn't support yet compared to Microsoft Project.

Done: [baseline](baseline.md), filters and [grouping](grouping.md), custom properties, costs, deadlines, [critical path](critical-path.md), Excel and CSV export, [print and PDF](print.md).

## Recommended order

Construction is the priority, but the features are useful for other teams too.

| #  | Feature                              | Why for construction                       | Why for everyone else            |
| -- | ------------------------------------ | ------------------------------------------ | -------------------------------- |
| 1  | **Comparing two versions**           | Proving delays to the owner (68%)          | What changed since last week     |
| 2  | **Progress tracking**                | Monthly or weekly updates                  | Weekly status                    |
| 3  | **People and crews on tasks**        | Crews and subcontractors (74%)             | Who does what                    |
| 4  | **Several calendars**                | Different crews and shifts (63%)           | Part-time staff, other countries |
| 5  | **Closing gaps** and **constraints** | Contract dates                             | Launch dates                     |

## All missing features

Grouped by priority for users of Microsoft Project in general, so it differs from the order above in places.

### High: people expect these on day one

| Missing feature     | What it does in Microsoft Project                                              | In Arktikum Gantt now | Survey |
| ------------------- | ------------------------------------------------------------------------------ | --------------------- | ------ |
| **People on tasks** | Shows who does what, on the bars and in a column. Their rates give the costs   | None                  | 74%    |

### Medium: regular use in serious plans

| Missing feature                  | What it does in Microsoft Project                                                              | In Arktikum Gantt now                                                       | Survey |
| -------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------ |
| **Comparing two versions**       | Shows what was added, removed and moved                                                        | Only the delay against a baseline. See [design](comparing-versions.md)      | 68%    |
| **Progress tracking**            | Status date, actual dates                                                                      | % on tasks and summaries, late tasks are red                                | –      |
| **Closing gaps and constraints** | Tasks move earlier when the ones before them end earlier, but not before a date like 10 March  | Auto-scheduling only moves tasks later. See [closing gaps](closing-gaps.md) | –      |
| **Several calendars**            | Different working days per person or team                                                      | One for the whole plan                                                      | 63%    |
| **Templates**                    | Start from a typical plan. Belongs in the app, not the library                                 | None                                                                        | 79%    |

### Low: specialists, or rarely used

| Missing feature                               | What it does in Microsoft Project                         | Survey      |
| --------------------------------------------- | --------------------------------------------------------- | ----------- |
| **Sorting, notes, date properties**           | Small things left from the finished features              | –           |
| **Automatic resource leveling**               | Moves tasks so nobody is overloaded                       | 26%, rarely |
| **Resources shared across projects**          | Plans one team over many projects                         | 42%, rarely |
| **Workload view**                             | Shows who is overloaded. Medium once people are supported | –           |
| **Recurring, split and inactive tasks**       | Weekly meetings, pauses, cancelled work                   | –           |
| **Earned value, network diagram, timesheets** | Formal reporting for large organisations                  | –           |

## Survey

The percentages are the share of firms that use the feature, from a
[survey of about 20 US construction firms](https://drum.lib.umd.edu/bitstream/handle/1903/7786/umi-umd-5069.pdf;sequence=1)
in 2007. It is small and old, so they are only a hint. The order itself is a judgment. "–" means that the survey
didn't ask about the feature.
