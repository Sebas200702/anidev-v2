/**
 * Image MIME detection from magic bytes.
 *
 * @module domains/media/utils/image/sniff-mime
 */

const startsWith = (buffer: Buffer, bytes: number[], offset = 0): boolean =>
  buffer.length >= offset + bytes.length &&
  bytes.every((byte, index) => buffer[offset + index] === byte)

const ascii = (text: string): number[] =>
  [...text].map((char) => char.codePointAt(0) ?? 0)

/**
 * Detects a web image format from its leading bytes.
 *
 * @param buffer - Image bytes
 * @returns `image/jpeg|png|webp|gif|avif`, or `undefined` when not recognised
 */
export const sniffImageMime = (buffer: Buffer): string | undefined => {
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return 'image/jpeg'
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47])) return 'image/png'
  if (startsWith(buffer, ascii('GIF8'))) return 'image/gif'
  if (startsWith(buffer, ascii('RIFF')) && startsWith(buffer, ascii('WEBP'), 8))
    return 'image/webp'
  if (
    startsWith(buffer, ascii('ftyp'), 4) &&
    (startsWith(buffer, ascii('avif'), 8) ||
      startsWith(buffer, ascii('avis'), 8))
  )
    return 'image/avif'
  return undefined
}
