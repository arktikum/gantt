import { CheckIcon } from '@/components/icons/CheckIcon.tsx'

import styles from './CheckMark.module.css'

interface CheckMarkProps {
  checked: boolean
}

export function CheckMark({ checked }: CheckMarkProps) {
  return (
    <CheckIcon
      className={checked ? undefined : styles.hidden}
      role="img"
      aria-label="Selected"
    />
  )
}
