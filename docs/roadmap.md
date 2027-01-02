# Roadmap

What Arktikum Gantt doesn't support yet compared to Microsoft Project.

## Recommended order

Construction is the priority, but the features are useful for other teams too.

| #  | Feature                                                             | Why for construction                                                  | Why for everyone else              |
| -- | ------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------- |
| 1  | **Custom fields**, with grouping and filtering                      | Trade (68%) and location (84%)                                        | Status, department, client, sprint |
| 2  | **Baseline** and comparing two versions                             | Proving delays to the owner (89% use baselines, 68% compare versions) | Plan versus reality                |
| 3  | **Print, PDF and Excel export**                                     | The schedule is often part of the contract                            | Status reports                     |
| 4  | **Progress tracking**: status date, actual dates, late tasks        | Monthly or weekly updates                                             | Weekly status                      |
| 5  | **Deadlines, constraints**                                          | Contract dates, slack                                                 | Launch dates                       |
| 6  | **People and crews on tasks**                                       | Crews and subcontractors (74%)                                        | Who does what                      |
| 7  | **Several calendars**                                               | Different crews and shifts (63%)                                      | Part-time staff, other countries   |
| 8  | **Costs**                                                           | Budget by task (79%)                                                  | Agencies, some IT                  |

## All missing features

Grouped by priority for users of Microsoft Project in general, so it differs from the order above in places.

### High: people expect these on day one

| Missing feature                 | What it does in Microsoft Project                                    | In Arktikum Gantt now                                                                                  | Survey             |
| ------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------ |
| **Baseline**                    | Saves the original plan and shows the delay against it               | Gray bars and the delay. No comparing of two versions. See [baseline](baseline.md)                     | 89%                |
| **People on tasks**             | Shows who does what, on the bars and in a column                     | None                                                                                                   | 74%                |
| **Print, PDF and Excel export** | Shares the plan with people who don't have the tool                  | Exports the tasks to Excel and CSV. No print and PDF                                                   | 63% (spreadsheets) |

### Medium: regular use in serious plans

| Missing feature                | What it does in Microsoft Project                                  | In Arktikum Gantt now                                                                                         | Survey            |
| ------------------------------ | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- | ----------------- |
| **Deadlines and constraints**  | "Must finish by 1 March", with a warning when it's missed          | None                                                                                                          | –                 |
| **Filter, sort and group**     | Shows only late tasks, one person's tasks, and so on               | `sorting` and `filtering` options exist but do nothing                                                        | –                 |
| **Project-wide critical path** | Shows what delays the final date, and how much slack each task has | For the whole project or for each linked chain. Slack is a column. See [critical path](critical-path.md)      | –                 |
| **Progress tracking**          | Summary %, status date, actual dates, late tasks                   | Only % on normal tasks. Summaries have none                                                                   | –                 |
| **Closing gaps**               | Tasks move earlier when the ones before them end earlier           | Auto-scheduling only moves tasks later. See [closing gaps](closing-gaps.md)                                   | –                 |
| **Notes and custom fields**    | Descriptions, status, department                                   | Texts, numbers and money, which the user adds. No notes, dates and lists of choices                           | 68% (trade codes) |
| **Costs**                      | Budget by task and resource                                        | A cost for each task, sums, and the difference to the baseline. No rates of people, and no import             | 79%               |
| **Several calendars**          | Different working days per person or team                          | One for the whole plan                                                                                        | 63%               |
| **Templates**                  | Start from a typical plan. Belongs in the app, not the library     | None                                                                                                          | 79%               |

### Low: specialists, or rarely used

| Missing feature                               | What it does in Microsoft Project                         | Survey      |
| --------------------------------------------- | --------------------------------------------------------- | ----------- |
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
