# Roadmap

What Arktikum Gantt doesn't support yet compared to Microsoft Project.

## Recommended order

Construction is the priority, but the features are useful for other teams too.

| #   | Feature                                                             | Why for construction                                                  | Why for everyone else              |
| --- | ------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------- |
| 1   | **Working days and holidays** in durations and lags                 | Site calendars, weather days                                          | Weekends and public holidays       |
| 2   | **Auto-scheduling** of dependent tasks, with a manual mode          | A late delivery moves all later work                                  | Same                               |
| 3   | **Outline editing and task table**                                  | Plans with hundreds of rows by phase and floor                        | Building a plan without the mouse  |
| 4   | **Custom fields**, with grouping and filtering                      | Trade (68%) and location (84%)                                        | Status, department, client, sprint |
| 5   | **Baseline** and comparing two versions                             | Proving delays to the owner (89% use baselines, 68% compare versions) | Plan versus reality                |
| 6   | **Print, PDF and Excel export**                                     | The schedule is often part of the contract                            | Status reports                     |
| 7   | **Progress tracking**: status date, actual dates, late tasks        | Monthly or weekly updates                                             | Weekly status                      |
| 8   | **Deadlines, constraints** and a critical path of the whole project | Contract dates, slack                                                 | Launch dates                       |
| 9   | **People and crews on tasks**                                       | Crews and subcontractors (74%)                                        | Who does what                      |
| 10  | **Several calendars**                                               | Different crews and shifts (63%)                                      | Part-time staff, other countries   |
| 11  | **Costs**                                                           | Budget by task (79%)                                                  | Agencies, some IT                  |

## All missing features

Grouped by priority for users of Microsoft Project in general, so it differs from the order above in places.

### High: people expect these on day one

| Missing feature                 | What it does in Microsoft Project                                    | In Arktikum Gantt now                                                                                           | Survey             |
| ------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------ |
| **Auto-scheduling**             | Moving a task moves everything that depends on it                    | Successors stay. `isDelayed` is calculated, but never shown                                                     | –                  |
| **Working days in durations**   | "3 days" from Friday ends on Tuesday, skipping weekends and holidays | Durations and lags use calendar days. `workingDays` has no effect, and holidays are only coloured in the header | –                  |
| **Task table with columns**     | Edit duration, dates, predecessors, % and resources like in Excel    | The list shows only the name                                                                                    | –                  |
| **Outline editing**             | Indent and outdent, create summaries and milestones                  | New tasks are always normal ones, their type can't change, and a task can't be dropped into an empty summary    | 74% (roll-up)      |
| **Baseline**                    | Saves the original plan and shows the delay against it               | None                                                                                                            | 89%                |
| **People on tasks**             | Shows who does what, on the bars and in a column                     | None                                                                                                            | 74%                |
| **Print, PDF and Excel export** | Shares the plan with people who don't have the tool                  | None                                                                                                            | 63% (spreadsheets) |

### Medium: regular use in serious plans

| Missing feature                | What it does in Microsoft Project                                  | In Arktikum Gantt now                                                                                         | Survey            |
| ------------------------------ | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- | ----------------- |
| **Deadlines and constraints**  | "Must finish by 1 March", with a warning when it's missed          | None                                                                                                          | –                 |
| **Filter, sort and group**     | Shows only late tasks, one person's tasks, and so on               | `sorting` and `filtering` options exist but do nothing                                                        | –                 |
| **Project-wide critical path** | Shows what delays the final date, and how much slack each task has | Calculated for each linked chain, so a short chain that ends months early is also critical. Slack isn't shown | –                 |
| **Progress tracking**          | Summary %, status date, actual dates, late tasks                   | Only % on normal tasks. Summaries have none                                                                   | –                 |
| **Editing links**              | Change the type or lag of a link                                   | It has to be deleted and created again                                                                        | –                 |
| **Notes and custom fields**    | Descriptions, status, department                                   | Name and one category                                                                                         | 68% (trade codes) |
| **Costs**                      | Budget by task and resource                                        | None                                                                                                          | 79%               |
| **Several calendars**          | Different working days per person or team                          | One, for display only                                                                                         | 63%               |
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
