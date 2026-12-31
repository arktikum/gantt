const MAC_LABELS: Record<string, string> = { Ctrl: '⌃', Meta: '⌘', Alt: '⌥', Shift: '⇧' }
const KEY_LABELS: Record<string, string> = { ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑' }

type KeyPress = Pick<KeyboardEvent, 'altKey' | 'ctrlKey' | 'key' | 'metaKey' | 'shiftKey'>

export function getShortcut({ ctrlKey, metaKey, altKey, shiftKey, key }: KeyPress): string {
  return [ctrlKey && 'Ctrl', metaKey && 'Meta', altKey && 'Alt', shiftKey && 'Shift', key].filter(Boolean).join('+')
}

export function getShortcutLabel(shortcut: string, isMac = navigator.platform.startsWith('Mac')): string {
  const labels = isMac ? { ...KEY_LABELS, ...MAC_LABELS } : KEY_LABELS
  return shortcut
    .split('+')
    .map((key) => labels[key] ?? key)
    .join(isMac ? '' : '+')
}
