/** So that "Floor 2" is before "Floor 10" */
const { compare } = new Intl.Collator(undefined, { numeric: true })

/** The names in `order` come first, and the others follow by name */
export function sortNames(names: Iterable<string>, order: readonly string[] = []): string[] {
  const getRank = (name: string) => (order.includes(name) ? order.indexOf(name) : order.length)
  return [...names].sort((a, b) => getRank(a) - getRank(b) || compare(a, b))
}
