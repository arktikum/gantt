export function requireNotNull<T>(value: T, message: string = 'value is null'): NonNullable<T> {
  if (value == null) {
    throw new Error(message)
  }
  return value
}
