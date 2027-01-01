/** Creating a format is slow, and the list shows many numbers while it scrolls */
const formats = new Map<string, Intl.NumberFormat>()

export function formatNumber(value: number, currency?: string): string {
  return getFormat(currency, 'auto').format(value)
}

/** With a plus for a positive change */
export function formatChange(value: number, currency?: string): string {
  return getFormat(currency, 'exceptZero').format(value)
}

function getFormat(currency: string | undefined, signDisplay: 'auto' | 'exceptZero'): Intl.NumberFormat {
  const key = `${currency} ${signDisplay}`
  const existing = formats.get(key)
  if (existing) return existing

  const format = new Intl.NumberFormat(undefined, {
    style: currency ? 'currency' : 'decimal',
    currency,
    // $ in every language, and not US$
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: 2,
    trailingZeroDisplay: 'stripIfInteger',
    signDisplay,
  })
  formats.set(key, format)
  return format
}
