import type { ITaskProperty } from '@arktikum/gantt-core'

export type PropertyKind = 'text' | 'enum' | 'number' | 'money'

export const KIND_NAMES: Record<PropertyKind, string> = {
  text: 'Text',
  enum: 'Choice',
  number: 'Number',
  money: 'Money',
}

export const ALL_KINDS = Object.keys(KIND_NAMES) as PropertyKind[]

const STRING_KINDS: readonly PropertyKind[] = ['text', 'enum']

export interface PropertyDraft {
  name: string
  kind: PropertyKind
  currency: string
  hasSum: boolean
  /** One in each line */
  options: string
}

export const NEW_PROPERTY: PropertyDraft = { name: '', kind: 'text', currency: 'USD', hasSum: true, options: '' }

export function toDraft(property: ITaskProperty): PropertyDraft {
  const { name } = property
  if (property.type === 'text') return { ...NEW_PROPERTY, name }
  if (property.type === 'enum') return { ...NEW_PROPERTY, name, kind: 'enum', options: property.options.join('\n') }

  const { currency, summary } = property
  return {
    ...NEW_PROPERTY,
    name,
    kind: currency ? 'money' : 'number',
    currency: currency ?? NEW_PROPERTY.currency,
    hasSum: summary === 'sum',
  }
}

/** The types that the saved values also fit */
export function getCompatibleKinds(kind: PropertyKind): readonly PropertyKind[] {
  return STRING_KINDS.includes(kind) ? STRING_KINDS : [kind]
}

export function toProperty(id: string, { name, kind, currency, hasSum, options }: PropertyDraft): ITaskProperty {
  if (kind === 'text') return { id, name: name.trim(), type: 'text' }
  if (kind === 'enum') return { id, name: name.trim(), type: 'enum', options: getLines(options) }

  return {
    id,
    name: name.trim(),
    type: 'number',
    ...(kind === 'money' && { currency }),
    ...(hasSum && { summary: 'sum' }),
  }
}

function getLines(text: string): string[] {
  const lines = text.split('\n').map((line) => line.trim())
  return [...new Set(lines)].filter(Boolean)
}
