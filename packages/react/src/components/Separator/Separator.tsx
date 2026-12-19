import styles from './separator.module.css'

export interface SeparatorProps {
  spaceLeft?: SeparatorSpace
  spaceRight?: SeparatorSpace
  variant?: SeparatorVariant
}

export type SeparatorSpace = 'SMALL' | 'MEDIUM' | 'LARGE'

export type SeparatorVariant = 'NORMAL' | 'BOLD'

export const SeparatorSpaceMap = {
  SMALL: 4,
  MEDIUM: 8,
  LARGE: 12,
} as Record<SeparatorSpace, number>

const Separator = (props: SeparatorProps) => {
  const { spaceLeft = 'MEDIUM', spaceRight = 'MEDIUM', variant = 'NORMAL' } = props
  const spaceLeftPx = `${SeparatorSpaceMap[spaceLeft]}px`
  const spaceRightPx = `${SeparatorSpaceMap[spaceRight]}px`
  return (
    <span
      className={`${styles.separator} ${variant == 'BOLD' ? styles.bold : ''}`}
      style={{
        marginLeft: spaceLeftPx,
        marginRight: spaceRightPx,
      }}
    ></span>
  )
}

export default Separator
