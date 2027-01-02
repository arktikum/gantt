import type { IDependency, IDependencyInput } from '@/types/index.ts'

import { MS_PER_DAY } from '@/utils/date.ts'

export function toDependencyInput(dependency: IDependency): IDependencyInput {
  return { ...dependency, lag: dependency.lag / MS_PER_DAY }
}
