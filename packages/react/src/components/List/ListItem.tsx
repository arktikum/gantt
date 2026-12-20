import type { ReactNode } from 'react'

import { memo, useCallback, useEffect, useRef, useState } from 'react'

import { ChevronIcon } from '@/components/icons/index.ts'

import type { ListItemId } from './List.tsx'

import styles from './ListItem.module.css'

export interface ListItemProps {
  id: ListItemId
  level: number
  y?: number
  name?: string
  icon?: ReactNode
  isSelected: boolean
  isEditing: boolean
  isCollapsed: boolean
  hasChildren: boolean
  dropPosition?: 'before' | 'after' | null
  children?: ReactNode
  onClick: (id: ListItemId, e: React.MouseEvent) => void
  onToggleCollapse: (id: ListItemId, e: React.MouseEvent) => void
  onCommitEdit: (id: ListItemId, value: string) => void
  onCancelEdit: (id: ListItemId) => void
  draggable?: boolean
  onDragStart?: (id: ListItemId, e: React.DragEvent<HTMLDivElement>) => void
  onDragOver?: (id: ListItemId, e: React.DragEvent<HTMLDivElement>) => void
  onDrop?: (id: ListItemId, e: React.DragEvent<HTMLDivElement>) => void
  onDragEnd?: () => void
}

export const ListItem = memo(function ListItem({
  id,
  level,
  y,
  name,
  icon,
  isSelected,
  isEditing,
  isCollapsed,
  hasChildren,
  dropPosition,
  children,
  onClick,
  onToggleCollapse,
  onCommitEdit,
  onCancelEdit,
  draggable,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: ListItemProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [editValue, setEditValue] = useState(name ?? '')

  useEffect(() => {
    if (isEditing) {
      setEditValue(name ?? '')
      requestAnimationFrame(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
      })
    }
  }, [isEditing, name])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        onCommitEdit(id, (e.target as HTMLInputElement).value)
      } else if (e.key === 'Escape') {
        e.preventDefault()
        onCancelEdit(id)
      }
    },
    [id, onCommitEdit, onCancelEdit]
  )

  const handleBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      onCommitEdit(id, e.target.value)
    },
    [id, onCommitEdit]
  )

  const rowClasses = [styles.row]
  if (isSelected) rowClasses.push(styles.selected)
  if (dropPosition === 'before') rowClasses.push(styles.dropBefore)
  if (dropPosition === 'after') rowClasses.push(styles.dropAfter)

  const expandClasses = [styles.expandButton]
  if (!hasChildren) expandClasses.push(styles.hidden)
  if (isCollapsed) expandClasses.push(styles.collapsed)

  const nameClasses = [styles.name]
  if (isSelected) nameClasses.push(styles.selected)

  return (
    <div
      className={rowClasses.join(' ')}
      style={
        y !== undefined
          ? { position: 'absolute', top: y, left: 0, right: 0 }
          : undefined
      }
      draggable={draggable === true && !isEditing}
      onDragStart={(e) => onDragStart?.(id, e)}
      onDragOver={(e) => onDragOver?.(id, e)}
      onDrop={(e) => onDrop?.(id, e)}
      onDragEnd={onDragEnd}
      onClick={(e) => onClick(id, e)}
    >
      <div
        className={styles.content}
        style={{ paddingLeft: 2 + level * 20 }}
      >
        <button
          className={expandClasses.join(' ')}
          onClick={(e) => onToggleCollapse(id, e)}
          tabIndex={-1}
        >
          <ChevronIcon className={styles.chevron} />
        </button>
        {isEditing ? (
          <input
            ref={inputRef}
            className={styles.editInput}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
          />
        ) : children !== undefined ? (
          children
        ) : (
          <>
            <span className={nameClasses.join(' ')}>{name}</span>
            {icon}
          </>
        )}
      </div>
    </div>
  )
})
