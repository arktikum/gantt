import type { CategoryId, IDependencyInput, ITaskInput } from '@arktikum/gantt-core'
import type { MsProject, MsProjectTask } from '@arktikum/ms-project-file'

import type { Baseline } from '@/hooks/useBaselines.ts'

import type { GanttData } from './mockData.ts'

import { WorkingTime } from './workingTime.ts'

const MINUTES_PER_DAY = 24 * 60

/** Microsoft Project has the baselines from 0 to 10 */
const BASELINE_NUMBERS = Array.from({ length: 11 }, (_, number) => number)

/** Inactive tasks are left out, because they are cancelled */
export function toGanttData(project: MsProject): GanttData {
  const activeTasks = getActiveTasks(project)
  const workingTime = new WorkingTime(project)
  const parentUids = new Set(activeTasks.map(({ parentUid }) => parentUid))

  return {
    tasks: activeTasks.map((task) => toTaskInput(task, workingTime, parentUids.has(task.uid))),
    dependencies: toDependencies(project, activeTasks),
  }
}

export function toBaselines(project: MsProject): Baseline[] {
  const activeTasks = getActiveTasks(project)
  const workingTime = new WorkingTime(project)
  return BASELINE_NUMBERS.map((number) => ({
    id: String(number),
    name: number === 0 ? 'Baseline' : `Baseline ${number}`,
    tasks: activeTasks.flatMap((task) => {
      const baseline = task.baselines.find((it) => it.number === number)
      // Without the hierarchy, so that a summary keeps its own saved dates
      return baseline ? toTaskInput({ ...task, ...baseline, parentUid: null }, workingTime, false) : []
    }),
  })).filter(({ tasks }) => tasks.length > 0)
}

function getActiveTasks({ tasks }: MsProject): MsProjectTask[] {
  return tasks.filter(({ isActive }) => isActive)
}

function toTaskInput(
  { uid, parentUid, name, type, start, finish, percentComplete, deadline }: MsProjectTask,
  workingTime: WorkingTime,
  hasChildren: boolean
): ITaskInput {
  const task = { id: uid, parentId: parentUid, name, deadline: deadline && workingTime.toDeadline(deadline) }
  if (type === 'summary' && hasChildren) {
    return { ...task, type }
  }

  const categoryId = getCategoryId(percentComplete)
  if (type === 'milestone') {
    return { ...task, type, categoryId, startDate: workingTime.toMilestoneDate(finish ?? start) }
  }

  return {
    ...task,
    // A summary without children is a linked project. It is shown as a task, because it has no other dates
    type: 'task',
    categoryId,
    ...workingTime.toTaskDates({ start, finish }),
    progress: percentComplete,
    finished: percentComplete === 100,
  }
}

function getCategoryId(percentComplete: number): CategoryId {
  if (percentComplete === 0) {
    return 'todo'
  }
  return percentComplete === 100 ? 'done' : 'in-progress'
}

function toDependencies(
  { dependencies, minutesPerDay }: MsProject,
  tasks: readonly MsProjectTask[]
): IDependencyInput[] {
  const tasksByUid = new Map(tasks.map((task) => [task.uid, task]))
  return dependencies.flatMap(({ predecessorUid, successorUid, type, lag }) => {
    const predecessor = tasksByUid.get(predecessorUid)
    if (!predecessor || !tasksByUid.has(successorUid)) {
      return []
    }
    const minutes = lag.unit === 'percent' ? ((predecessor.durationMinutes ?? 0) * lag.value) / 100 : lag.value
    const lagDays = minutes / (lag.elapsed ? MINUTES_PER_DAY : minutesPerDay)
    return { predecessorId: predecessorUid, successorId: successorUid, type, lag: lagDays }
  })
}
