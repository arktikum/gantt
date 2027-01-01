/** Number of bytes and the value */
type Field = readonly [size: 2 | 4, value: number]

const ZIP_VERSION = 20
/** 1 January 1980, the earliest date in a zip */
const DATE = 0x21

/** Creates a zip archive without compression. The names of the files have to be in ASCII. */
export function createZip(files: Readonly<Record<string, string>>): Uint8Array {
  const encoder = new TextEncoder()
  const entries: Uint8Array[] = []
  const directory: Uint8Array[] = []
  let offset = 0

  for (const [path, text] of Object.entries(files)) {
    const name = encoder.encode(path)
    const data = encoder.encode(text)
    const description: Field[] = [
      [2, ZIP_VERSION],
      [2, 0], // Flags
      [2, 0], // No compression
      [2, 0], // Time
      [2, DATE],
      [4, getCrc32(data)],
      [4, data.length],
      [4, data.length],
      [2, name.length],
      [2, 0], // Extra fields
    ]
    const entry = concat([toBytes([[4, 0x04034b50], ...description]), name, data])
    entries.push(entry)
    directory.push(
      toBytes([
        [4, 0x02014b50],
        [2, ZIP_VERSION],
        ...description,
        [2, 0], // Comment
        [2, 0], // Disk
        [2, 0], // Internal attributes
        [4, 0], // External attributes
        [4, offset],
      ]),
      name
    )
    offset += entry.length
  }

  const directoryBytes = concat(directory)
  const end = toBytes([
    [4, 0x06054b50],
    [2, 0], // Disk
    [2, 0], // Disk of the directory
    [2, entries.length],
    [2, entries.length],
    [4, directoryBytes.length],
    [4, offset],
    [2, 0], // Comment
  ])
  return concat([...entries, directoryBytes, end])
}

function toBytes(fields: readonly Field[]): Uint8Array {
  const view = new DataView(new ArrayBuffer(fields.reduce((sum, [size]) => sum + size, 0)))
  let offset = 0
  for (const [size, value] of fields) {
    if (size === 2) view.setUint16(offset, value, true)
    else view.setUint32(offset, value, true)
    offset += size
  }
  return new Uint8Array(view.buffer)
}

function concat(parts: readonly Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((sum, { length }) => sum + length, 0))
  let offset = 0
  for (const part of parts) {
    result.set(part, offset)
    offset += part.length
  }
  return result
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, byte) => {
  let value = byte
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1
  }
  return value
})

function getCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ byte) & 0xff]!
  }
  return (crc ^ 0xffffffff) >>> 0
}
