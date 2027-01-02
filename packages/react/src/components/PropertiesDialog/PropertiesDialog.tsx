import type { ITaskProperty } from '@arktikum/gantt-core'

import { Button, ChevronIcon, CloseIcon, Dialog, IconButton, PlusIcon } from '@arktikum/components-react'
import { useState } from 'react'

import { getUsedValues } from '@/components/TaskList/taskFilter.ts'
import { useTaskStore } from '@/hooks/useGantt.ts'

import type { PropertyDraft } from './propertyDraft.ts'

import styles from './PropertiesDialog.module.css'
import { ALL_KINDS, getCompatibleKinds, NEW_PROPERTY, toDraft, toProperty } from './propertyDraft.ts'
import { PropertyForm } from './PropertyForm.tsx'
import { PropertyList } from './PropertyList.tsx'

type View =
  | { type: 'list' | 'add' }
  | { type: 'edit'; property: ITaskProperty; draft: PropertyDraft }
  | { type: 'delete'; property: ITaskProperty }

const LIST: View = { type: 'list' }

interface PropertiesDialogProps {
  properties: readonly ITaskProperty[]
  onChange: (properties: ITaskProperty[]) => void
  onClose: () => void
}

export function PropertiesDialog({ properties, onChange, onClose }: PropertiesDialogProps) {
  const taskStore = useTaskStore()
  const [view, setView] = useState<View>(LIST)
  const showList = () => setView(LIST)

  const showEditForm = (property: ITaskProperty) => {
    const draft = toDraft(property)
    // So that the tasks keep their values if the user turns the text into a choice
    if (property.type === 'text') draft.options = getUsedValues(taskStore, property).join('\n')
    setView({ type: 'edit', property, draft })
  }

  const handleAdd = (draft: PropertyDraft) => {
    onChange([...properties, toProperty(Date.now().toString(36), draft)])
    showList()
  }

  const handleEdit = (id: string, draft: PropertyDraft) => {
    onChange(properties.map((it) => (it.id === id ? toProperty(id, draft) : it)))
    showList()
  }

  const handleDelete = (id: string) => {
    onChange(properties.filter((it) => it.id !== id))
    showList()
  }

  return (
    // Otherwise the shortcuts of the chart would change the selected tasks
    <div
      className={styles.root}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <Dialog
        className={styles.dialog}
        title={
          <div className={styles.header}>
            {view.type !== 'list' && (
              <IconButton
                className={styles.back}
                title="Back"
                onClick={showList}
              >
                <ChevronIcon />
              </IconButton>
            )}
            <span className={styles.title}>{getTitle(view)}</span>
            {view.type === 'list' && (
              <IconButton
                title="Add property"
                onClick={() => setView({ type: 'add' })}
              >
                <PlusIcon />
              </IconButton>
            )}
            <IconButton
              title="Close"
              onClick={onClose}
            >
              <CloseIcon />
            </IconButton>
          </div>
        }
        onClose={view.type === 'list' ? onClose : showList}
      >
        <div className={styles.body}>
          {view.type === 'list' && (
            <PropertyList
              properties={properties}
              onEdit={showEditForm}
              onDelete={(property) => setView({ type: 'delete', property })}
            />
          )}
          {view.type === 'add' && (
            <PropertyForm
              initialDraft={NEW_PROPERTY}
              kinds={ALL_KINDS}
              onSave={handleAdd}
              onCancel={showList}
            />
          )}
          {view.type === 'edit' && (
            <PropertyForm
              initialDraft={view.draft}
              kinds={getCompatibleKinds(view.draft.kind)}
              onSave={(draft) => handleEdit(view.property.id, draft)}
              onCancel={showList}
            />
          )}
          {view.type === 'delete' && (
            <>
              <p className={styles.text}>It disappears from all tasks. This can't be undone.</p>
              <div className={styles.footer}>
                <Button onClick={showList}>Cancel</Button>
                <Button
                  variant="primary"
                  onClick={() => handleDelete(view.property.id)}
                >
                  Delete
                </Button>
              </div>
            </>
          )}
        </div>
      </Dialog>
    </div>
  )
}

function getTitle(view: View): string {
  switch (view.type) {
    case 'list':
      return 'Properties'
    case 'add':
      return 'New property'
    case 'edit':
      return 'Edit property'
    case 'delete':
      return `Delete "${view.property.name}"?`
  }
}
