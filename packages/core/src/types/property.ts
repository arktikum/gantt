/** A custom property that the app adds to tasks. Its values are in `properties` of the tasks, by the id. */
export type ITaskProperty = ITextProperty | INumberProperty

interface IPropertyBase {
  readonly id: string
  name: string
}

export interface ITextProperty extends IPropertyBase {
  readonly type: 'text'
}

export interface INumberProperty extends IPropertyBase {
  readonly type: 'number'
  /** Like USD. The values are amounts of money then. */
  currency?: string
  /** Summaries show the sum of their subtasks instead of an own value */
  summary?: 'sum'
}

export type TaskPropertyValue = string | number

export type ITaskPropertyValues = Readonly<Record<string, TaskPropertyValue | undefined>>
