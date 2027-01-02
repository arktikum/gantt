import { CloseIcon, IconButton } from '@arktikum/components-react'

import { useGanttContext } from '@/context/index.ts'

import styles from './FilterStatus.module.css'

interface FilterStatusProps {
  onClear: () => void
}

/** Without it, the user may think that the hidden tasks are gone */
export function FilterStatus({ onClear }: FilterStatusProps) {
  const { controller } = useGanttContext()

  return (
    <span className={styles.status}>
      {controller.matchingTaskCount} of {controller.taskCount}
      <IconButton
        title="Clear filter"
        onClick={onClear}
      >
        <CloseIcon />
      </IconButton>
    </span>
  )
}
