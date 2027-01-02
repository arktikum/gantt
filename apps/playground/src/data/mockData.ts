import type { IDependencyInput, ITaskCategory, ITaskInput } from '@arktikum/gantt-core'

export const CATEGORIES: readonly ITaskCategory[] = [
  { id: 'todo', title: 'To do', color: '#94a3b8' },
  { id: 'in-progress', title: 'In progress', color: '#3b82f6' },
  { id: 'done', title: 'Done', color: '#22c55e' },
]

/** Public holidays in the US */
export const HOLIDAYS: readonly Date[] = [
  new Date('2024-01-15'),
  new Date('2024-02-19'),
  new Date('2024-05-27'),
  new Date('2024-06-19'),
  new Date('2024-07-04'),
]

const PROJECT_NAMES = ['Project Alpha', 'Project Beta']

const PHASE_NAMES = ['Planning', 'Design', 'Development', 'Testing', 'Deployment']

const TASK_NAMES_BY_PHASE: Record<string, string[]> = {
  Planning: [
    'Requirements gathering',
    'Stakeholder interviews',
    'Scope definition',
    'Risk assessment',
    'Resource planning',
    'Budget estimation',
    'Timeline planning',
    'Kickoff meeting',
    'Documentation setup',
    'Tool selection',
  ],
  Design: [
    'UI/UX research',
    'Wireframing',
    'Mockup creation',
    'Design review',
    'Style guide',
    'Component library',
    'Prototype development',
    'User testing',
    'Design iteration',
    'Final approval',
  ],
  Development: [
    'Environment setup',
    'Database design',
    'API development',
    'Frontend scaffolding',
    'Authentication module',
    'Core features',
    'Integration work',
    'Performance optimization',
    'Code review',
    'Documentation',
  ],
  Testing: [
    'Test plan creation',
    'Unit testing',
    'Integration testing',
    'E2E testing',
    'Performance testing',
    'Security audit',
    'Bug fixing',
    'Regression testing',
    'UAT preparation',
    'Sign-off',
  ],
  Deployment: [
    'Deployment planning',
    'Infrastructure setup',
    'CI/CD pipeline',
    'Staging deployment',
    'Load testing',
    'Production deployment',
    'Monitoring setup',
    'Documentation update',
    'Training',
    'Handover',
  ],
}

const DEPARTMENTS: Record<string, string> = {
  Planning: 'Management',
  Design: 'Design',
  Development: 'Engineering',
  Testing: 'Quality',
  Deployment: 'Operations',
}

const MILESTONE_NAMES: Record<string, string[]> = {
  Planning: ['Planning Complete'],
  Design: ['Design Approved'],
  Development: ['MVP Ready'],
  Testing: ['QA Sign-off'],
  Deployment: ['Go Live'],
}

function addBusinessDays(date: Date, days: number): Date {
  const result = new Date(date)
  let added = 0
  while (added < days) {
    result.setUTCDate(result.getUTCDate() + 1)
    const dayOfWeek = result.getUTCDay()
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      added++
    }
  }
  return result
}

function getRandomProgress(phaseIndex: number, totalPhases: number): number {
  const baseProgress = Math.max(0, 100 - (phaseIndex / totalPhases) * 120)
  const variance = Math.random() * 20 - 10
  return Math.max(0, Math.min(100, Math.round(baseProgress + variance)))
}

function getCategoryId(progress: number): string {
  if (progress === 0) return 'todo'
  return progress === 100 ? 'done' : 'in-progress'
}

function getRandomDependencyType(): 'FS' | 'SS' | 'FF' | 'SF' {
  const rand = Math.random()
  if (rand < 0.7) return 'FS'
  if (rand < 0.85) return 'SS'
  if (rand < 0.95) return 'FF'
  return 'SF'
}

export interface GanttData {
  tasks: ITaskInput[]
  dependencies: IDependencyInput[]
}

export function generateMockData(targetCount: number = 100): GanttData {
  const tasks: ITaskInput[] = []
  const dependencies: IDependencyInput[] = []

  const baseDate = new Date('2024-01-08') // Start on a Monday
  let currentDate = new Date(baseDate)

  // Calculate how many projects we need to reach targetCount
  // Each project generates ~55 tasks (5 phases * 9 tasks + 5 milestones + 5 summaries + 1 project)
  const tasksPerProject = 60
  const projectCount = Math.max(1, Math.ceil(targetCount / tasksPerProject))

  for (let p = 0; p < projectCount; p++) {
    const projectId = `project-${p + 1}`
    const projectName = p < PROJECT_NAMES.length ? PROJECT_NAMES[p] : `Project ${p + 1}`

    tasks.push({
      id: projectId,
      name: projectName,
      type: 'summary',
    })

    const phasesToUse = p === 0 ? PHASE_NAMES : PHASE_NAMES.slice(0, 4)

    for (let ph = 0; ph < phasesToUse.length; ph++) {
      if (tasks.length >= targetCount) break

      const phaseName = phasesToUse[ph]
      const phaseId = `${projectId}-phase-${ph + 1}`

      tasks.push({
        id: phaseId,
        name: phaseName,
        type: 'summary',
        parentId: projectId,
      })

      const taskNames = TASK_NAMES_BY_PHASE[phaseName] ?? []
      const tasksToCreate = Math.min(taskNames.length, 8 + Math.floor(Math.random() * 4))
      const phaseTasks: string[] = []

      for (let t = 0; t < tasksToCreate; t++) {
        if (tasks.length >= targetCount) break

        const taskId = `${phaseId}-task-${t + 1}`
        const duration = 2 + Math.floor(Math.random() * 8)
        const startDate = new Date(currentDate)
        const endDate = addBusinessDays(startDate, duration)
        const progress = getRandomProgress(ph, phasesToUse.length)

        tasks.push({
          id: taskId,
          name: t < taskNames.length ? taskNames[t] : `Task ${t + 1}`,
          parentId: phaseId,
          startDate,
          endDate,
          progress,
          categoryId: getCategoryId(progress),
          properties: {
            cost: duration * (4 + Math.floor(Math.random() * 9)) * 100,
            department: DEPARTMENTS[phaseName!],
          },
        })

        phaseTasks.push(taskId)

        // Advance date with some overlap for parallel work
        const advance = Math.max(1, Math.floor(duration * 0.4))
        currentDate = addBusinessDays(currentDate, advance)
      }

      // Create dependencies within phase
      for (let i = 1; i < phaseTasks.length; i++) {
        if (Math.random() < 0.5) {
          const predecessorIndex = Math.max(0, i - 1 - Math.floor(Math.random() * 2))
          const predecessorId = phaseTasks[predecessorIndex]
          const successorId = phaseTasks[i]
          if (predecessorId && successorId) {
            dependencies.push({
              predecessorId,
              successorId,
              type: getRandomDependencyType(),
              lag: Math.random() < 0.15 ? Math.floor(Math.random() * 2) + 1 : 0,
            })
          }
        }
      }

      // Add milestone at phase end
      if (tasks.length < targetCount) {
        const milestoneNames = MILESTONE_NAMES[phaseName] ?? []
        if (milestoneNames.length > 0) {
          const milestoneId = `${phaseId}-milestone`
          tasks.push({
            id: milestoneId,
            name: milestoneNames[0],
            type: 'milestone',
            parentId: phaseId,
            startDate: new Date(currentDate),
            // The second one is missed
            deadline: ph === 1 ? new Date(currentDate) : addBusinessDays(currentDate, 3),
          })

          // Add dependency from last task to milestone
          const lastTask = phaseTasks[phaseTasks.length - 1]
          if (lastTask) {
            dependencies.push({
              predecessorId: lastTask,
              successorId: milestoneId,
              type: 'FS',
            })
          }
        }
      }

      // Gap between phases
      currentDate = addBusinessDays(currentDate, 2)
    }

    if (tasks.length >= targetCount) break

    // Gap between projects
    currentDate = addBusinessDays(currentDate, 5)
  }

  return { tasks, dependencies }
}
