import type { ITaskCategory, ITaskProperty, Task, TaskType } from '@arktikum/gantt-core'
import type { FormEvent, KeyboardEvent } from 'react'

import {
  Button,
  CloseIcon,
  FormLayout,
  FormRow,
  IconButton,
  Input,
  Select,
  Switcher,
  SwitcherItem,
  ValueInput,
} from '@arktikum/components-react'
import { isSum } from '@arktikum/gantt-core'
import { useId, useLayoutEffect, useRef, useState } from 'react'

import { useAutoScheduling, useGantt } from '@/hooks/index.ts'
import { useTaskStore } from '@/hooks/useGantt.ts'

import type { TaskDraft } from './taskDraft.ts'

import { DeadlineRow } from './DeadlineRow.tsx'
import { setPropertyValue } from './propertyValues.ts'
import { applyDraft } from './taskDates.ts'
import { TaskDatesRows } from './TaskDatesRows.tsx'
import styles from './TaskEditor.module.css'
import { TaskPropertyRow } from './TaskPropertyRow.tsx'

export interface TaskEditorProps {
  task: Task
  categories?: readonly ITaskCategory[]
  properties?: readonly ITaskProperty[]
  onClose: () => void
}

/** Panel at the bottom of the task list. Pass the id of the task as `key`, so that every task gets its own draft. */
export function TaskEditor({ task, categories = [], properties = [], onClose }: TaskEditorProps) {
  const controller = useGantt()
  const taskStore = useTaskStore()
  const schedule = useAutoScheduling()
  const ref = useRef<HTMLDivElement>(null)
  const id = useId()
  const [draft, setDraft] = useState<TaskDraft>({})
  const type = draft.type ?? task.type
  const savedDates = taskStore.getTaskDates(task.id)
  const hasSubtasks = taskStore.getChildren(task.id).length > 0
  const categoryId = draft.categoryId === undefined ? task.categoryId : draft.categoryId

  // The list scrolls together with the chart, so its last rows need the space that the panel takes
  useLayoutEffect(() => {
    const panel = ref.current
    if (!panel) return

    const updateInset = () => controller.setViewport({ bottomInset: panel.offsetHeight })
    updateInset()
    const observer = new ResizeObserver(updateInset)
    observer.observe(panel)
    return () => {
      observer.disconnect()
      controller.setViewport({ bottomInset: 0 })
    }
  }, [controller])

  useLayoutEffect(() => {
    controller.scrollToTask(task.id)
  }, [controller, task.id])

  const change = (changes: TaskDraft) => setDraft((current) => ({ ...current, ...changes }))

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    onClose()
    if (Object.keys(draft).length > 0) {
      controller.batch(() => {
        controller.updateTask(task.id, draft)
        if (draft.startDate || draft.endDate || draft.type) schedule(task.id)
      })
    }
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
    // The hotkeys that remove the selected tasks
    if (e.key === 'Backspace' || e.key === 'Delete') e.stopPropagation()
  }

  return (
    <div
      ref={ref}
      className={styles.panel}
      role="region"
      aria-label="Edit task"
      onKeyDown={handleKeyDown}
    >
      <form
        className={styles.card}
        onSubmit={handleSubmit}
      >
        <div className={styles.header}>
          <IconButton
            title="Close"
            onClick={onClose}
          >
            <CloseIcon />
          </IconButton>
        </div>
        <FormLayout className={styles.fields}>
          <FormRow
            label="Name"
            htmlFor={`${id}-name`}
          >
            <Input
              id={`${id}-name`}
              autoFocus
              required
              value={draft.name ?? task.name}
              onChange={(e) => change({ name: e.target.value })}
            />
          </FormRow>
          {!hasSubtasks && (
            <FormRow label="Type">
              <Switcher
                className={styles.type}
                aria-label="Type"
                size="small"
                value={type}
                onValueChange={(value) => change({ type: value as TaskType })}
              >
                <SwitcherItem value="task">Task</SwitcherItem>
                <SwitcherItem value="milestone">Milestone</SwitcherItem>
              </Switcher>
            </FormRow>
          )}
          {savedDates && (
            <TaskDatesRows
              type={type}
              dates={applyDraft(savedDates, draft)}
              onChange={change}
            />
          )}
          <DeadlineRow
            savedDeadline={task.deadline}
            onChange={(deadline) => change({ deadline })}
          />
          {type === 'task' && (
            <FormRow
              label="Progress"
              htmlFor={`${id}-progress`}
            >
              <ValueInput
                id={`${id}-progress`}
                type="number"
                style={{ width: 60 }}
                min={0}
                max={100}
                value={String(draft.progress ?? (task.type === 'task' ? task.progress : 0))}
                onChange={(value) => change({ progress: Number(value) })}
              />
              %
            </FormRow>
          )}
          {categories.length > 0 && (
            <FormRow
              label="Category"
              htmlFor={`${id}-category`}
            >
              <Select
                id={`${id}-category`}
                width="fullWidth"
                value={categories.findIndex((it) => it.id === categoryId)}
                onChange={(e) => change({ categoryId: categories[Number(e.target.value)]?.id ?? null })}
              >
                <option value={-1}>No category</option>
                {categories.map((category, index) => (
                  <option
                    key={category.id}
                    value={index}
                  >
                    {category.title}
                  </option>
                ))}
              </Select>
            </FormRow>
          )}
          {properties
            .filter((property) => !isSum(property, type))
            .map((property) => (
              <TaskPropertyRow
                key={property.id}
                property={property}
                savedValue={task.properties?.[property.id]}
                onChange={(text) =>
                  change({ properties: setPropertyValue(draft.properties ?? task.properties, property, text) })
                }
              />
            ))}
        </FormLayout>
        <div className={styles.footer}>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            type="submit"
          >
            Apply
          </Button>
        </div>
      </form>
    </div>
  )
}
