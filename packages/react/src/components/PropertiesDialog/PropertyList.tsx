import type { ITaskProperty } from '@arktikum/gantt-core'

import { EditIcon, IconButton, Menu, MenuItem, MoreIcon, TrashIcon } from '@arktikum/components-react'

import styles from './PropertiesDialog.module.css'
import { KIND_NAMES, toDraft } from './propertyDraft.ts'

interface PropertyListProps {
  properties: readonly ITaskProperty[]
  onEdit: (property: ITaskProperty) => void
  onDelete: (property: ITaskProperty) => void
}

export function PropertyList({ properties, onEdit, onDelete }: PropertyListProps) {
  if (properties.length === 0) return <p className={styles.text}>No properties yet</p>

  return (
    <ul className={styles.list}>
      {properties.map((property) => (
        <li
          key={property.id}
          className={styles.property}
        >
          <span className={styles.name}>{property.name}</span>
          <span className={styles.kind}>{getDescription(property)}</span>
          <Menu
            aria-label="Actions"
            renderTrigger={(props) => (
              <IconButton
                title="Actions"
                {...props}
              >
                <MoreIcon />
              </IconButton>
            )}
          >
            <MenuItem
              icon={<EditIcon />}
              onClick={() => onEdit(property)}
            >
              Edit
            </MenuItem>
            <MenuItem
              icon={<TrashIcon />}
              onClick={() => onDelete(property)}
            >
              Delete
            </MenuItem>
          </Menu>
        </li>
      ))}
    </ul>
  )
}

function getDescription(property: ITaskProperty): string {
  const name = KIND_NAMES[toDraft(property).kind]
  return property.type === 'number' && property.summary ? `${name}, sum` : name
}
