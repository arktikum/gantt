import type { ButtonHTMLAttributes } from 'react'

import styles from './Button.module.css'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'link' | 'icon'
}

export function Button({ className, type = 'button', variant = 'link', ...props }: ButtonProps) {
  const variantClass = variant === 'icon' ? styles.icon : styles.link
  const classes = [styles.button, variantClass, className].filter(Boolean).join(' ')

  return (
    <button
      className={classes}
      type={type}
      {...props}
    />
  )
}
