import type { ITaskProperty, ITaskPropertyValues } from '@arktikum/gantt-core'

/** An empty text removes the value */
export function setPropertyValue(
  values: ITaskPropertyValues | undefined,
  property: ITaskProperty,
  text: string
): ITaskPropertyValues {
  const value = property.type === 'number' ? Number(text) : text
  return { ...values, [property.id]: text === '' ? undefined : value }
}
