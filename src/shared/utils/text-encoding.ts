/**
 * Text decoding helpers for upstream payloads with unreliable encodings.
 *
 * @module shared/utils/text-encoding
 * @remarks
 * Some subtitle providers serve UTF-8 that was already read as windows-1252
 * and encoded again (`á` arrives as `Ã¡`). The bytes on the wire are valid
 * UTF-8, so no decoder choice can fix it; {@link repairMojibake} undoes the
 * extra layer only when the round trip is provably safe.
 */

/** windows-1252 code points in 0x80-0x9F, keyed by the byte they encode. */
const CP1252_HIGH = [
  0x20ac, 0x81, 0x201a, 0x192, 0x201e, 0x2026, 0x2020, 0x2021, 0x2c6, 0x2030,
  0x160, 0x2039, 0x152, 0x8d, 0x17d, 0x8f, 0x90, 0x2018, 0x2019, 0x201c, 0x201d,
  0x2022, 0x2013, 0x2014, 0x2dc, 0x2122, 0x161, 0x203a, 0x153, 0x9d, 0x17e,
  0x178,
]

const BYTE_BY_CODE_POINT = new Map(
  CP1252_HIGH.map((codePoint, index) => [codePoint, 0x80 + index])
)

/**
 * A UTF-8 lead byte (`Â`, `Ã`, `â`) read as windows-1252, followed by a
 * continuation byte read the same way. Legitimate text such as `Ãngel` has an
 * ASCII letter after the capital and never matches.
 */
const MOJIBAKE_PAIR = /[ÂÃâ][\u0080-¿ŒœŠšŸŽžƒˆ˜–—‘-„†-•…‰‹›€™]/g

const countSuspicious = (text: string): number =>
  text.match(MOJIBAKE_PAIR)?.length ?? 0

const toWindows1252Bytes = (text: string): Uint8Array | undefined => {
  const bytes = new Uint8Array(text.length)
  let length = 0
  for (const char of text) {
    const codePoint = char.codePointAt(0) as number
    const byte =
      codePoint < 0x100 ? codePoint : BYTE_BY_CODE_POINT.get(codePoint)
    if (byte === undefined) return undefined
    bytes[length++] = byte
  }
  return bytes.subarray(0, length)
}

/**
 * Undoes one layer of UTF-8-as-windows-1252 double encoding.
 *
 * @param text - Decoded text, possibly mojibake
 * @returns The repaired text, or `text` unchanged when it does not look like
 * mojibake, holds characters windows-1252 cannot encode, does not round-trip
 * to valid UTF-8, or the result would not be cleaner
 * @example repairMojibake('cuÃ¡l') // 'cuál'
 */
export const repairMojibake = (text: string): string => {
  const suspicious = countSuspicious(text)
  if (suspicious === 0) return text
  const bytes = toWindows1252Bytes(text)
  if (!bytes) return text
  try {
    const repaired = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    return countSuspicious(repaired) < suspicious ? repaired : text
  } catch {
    return text
  }
}

/**
 * Decodes bytes as UTF-8, falling back to windows-1252 for invalid sequences,
 * then repairs double-encoded text.
 *
 * @param bytes - Raw upstream body
 */
export const decodeText = (bytes: Uint8Array): string => {
  try {
    return repairMojibake(
      new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    )
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}
