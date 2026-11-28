import styles from './ConnectorDot.module.css'

export type ConnectorDotSide = 'left' | 'right'

export interface ConnectorDotProps {
  side: ConnectorDotSide
  withBridge?: boolean
  className?: string
  style?: React.CSSProperties
  onMouseDown?: (e: React.MouseEvent<HTMLDivElement>) => void
}

export const CONNECTOR_ANCHOR_CLASS = styles.anchor

export function ConnectorDot({ side, withBridge, className, style, onMouseDown }: ConnectorDotProps) {
  const classNames = [styles.dot, side === 'left' ? styles.left : styles.right]
  if (withBridge) classNames.push(styles.withBridge)
  if (className) classNames.push(className)

  return (
    <div
      className={classNames.join(' ')}
      style={style}
      onMouseDown={onMouseDown}
    />
  )
}
