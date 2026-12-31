import { IconButton, Menu, MenuItem, PlusIcon } from '@arktikum/components-react'

import { useTaskCreation } from '@/hooks/index.ts'

export function AddTaskMenu() {
  const { createTaskAtToday, createMilestone, createSummary } = useTaskCreation()

  return (
    <Menu
      aria-label="Add"
      renderTrigger={(props) => (
        <IconButton
          title="Add"
          {...props}
        >
          <PlusIcon />
        </IconButton>
      )}
    >
      <MenuItem onClick={createTaskAtToday}>Task</MenuItem>
      <MenuItem onClick={createMilestone}>Milestone</MenuItem>
      <MenuItem onClick={createSummary}>Summary</MenuItem>
    </Menu>
  )
}
