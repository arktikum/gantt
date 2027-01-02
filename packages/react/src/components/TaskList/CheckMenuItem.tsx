import type { ReactNode } from 'react'

import { MenuItem } from '@arktikum/components-react'

import { CheckMark } from './CheckMark.tsx'

interface CheckMenuItemProps {
  checked: boolean
  /** For a menu where the user can check several items */
  keepOpen?: boolean
  onClick: () => void
  children: ReactNode
}

export function CheckMenuItem({ checked, keepOpen, onClick, children }: CheckMenuItemProps) {
  return (
    <MenuItem
      icon={<CheckMark checked={checked} />}
      keepOpen={keepOpen}
      onClick={onClick}
    >
      {children}
    </MenuItem>
  )
}
