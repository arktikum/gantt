import type { ITaskProperty } from '@arktikum/gantt-core'

export const PROPERTIES: readonly ITaskProperty[] = [
  { id: 'cost', name: 'Cost', type: 'number', currency: 'USD', summary: 'sum' },
  {
    id: 'department',
    name: 'Department',
    type: 'enum',
    options: ['Management', 'Design', 'Engineering', 'Quality', 'Operations'],
  },
]
