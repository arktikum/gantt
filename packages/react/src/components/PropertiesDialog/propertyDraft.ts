import type { ITaskProperty } from '@arktikum/gantt-core'

export type PropertyKind = 'text' | 'number' | 'money'

export const KIND_NAMES: Record<PropertyKind, string> = { text: 'Text', number: 'Number', money: 'Money' }

export interface PropertyDraft {
  name: string
  kind: PropertyKind
  currency: string
  hasSum: boolean
}

export const NEW_PROPERTY: PropertyDraft = { name: '', kind: 'text', currency: 'USD', hasSum: true }

export function toDraft(property: ITaskProperty): PropertyDraft {
  const { name } = property
  if (property.type === 'text') return { ...NEW_PROPERTY, name }

  const { currency, summary } = property
  return {
    name,
    kind: currency ? 'money' : 'number',
    currency: currency ?? NEW_PROPERTY.currency,
    hasSum: summary === 'sum',
  }
}

export function toProperty(id: string, { name, kind, currency, hasSum }: PropertyDraft): ITaskProperty {
  if (kind === 'text') return { id, name: name.trim(), type: 'text' }

  return {
    id,
    name: name.trim(),
    type: 'number',
    ...(kind === 'money' && { currency }),
    ...(hasSum && { summary: 'sum' }),
  }
}
