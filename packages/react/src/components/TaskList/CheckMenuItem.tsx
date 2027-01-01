import type { ReactNode } from 'react'

import { MenuItem } from '@arktikum/components-react'

import { CheckIcon } from '@/components/icons/CheckIcon.tsx'

import styles from './CheckMenuItem.module.css'

interface CheckMenuItemProps {
  checked: boolean
  onClick: () => void
  children: ReactNode
}

export function CheckMenuItem({ checked, onClick, children }: CheckMenuItemProps) {
  return (
    <MenuItem
      icon={
        <CheckIcon
          className={checked ? undefined : styles.hidden}
          role="img"
          aria-label="Selected"
        />
      }
      onClick={onClick}
    >
      {children}
    </MenuItem>
  )
}
