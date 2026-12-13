/**
 * Splits lyric lines into CJK segments (translated) and the rest (kept).
 *
 * @module domains/music/services/lyrics-translation/segments
 * @remarks Latin text such as `Anytime anywhere yah` is never sent to the
 * provider; only kana, kanji and hangul runs are, then put back in place.
 */

/** Kana, kanji, hangul and their marks (the kana block already holds `ー` and `・`). */
const CJK = '぀-ヿㇰ-ㇿ㐀-䶿一-鿿가-힯ｦ-ﾟ々〜'

const CJK_RUN = new RegExp(`[${CJK}](?:[${CJK}、。！？!?,\\s]*[${CJK}])?`, 'g')

/** A line cut into alternating kept text and translatable segments. */
export interface LineParts {
  /** `kept[i]` precedes `cjk[i]`; the last entry trails the final segment. */
  kept: string[]
  cjk: string[]
}

/** Cuts `line` around its CJK runs. */
export const splitSegments = (line: string): LineParts => {
  const kept: string[] = []
  const cjk: string[] = []
  let cursor = 0
  for (const match of line.matchAll(CJK_RUN)) {
    kept.push(line.slice(cursor, match.index))
    cjk.push(match[0].trim())
    cursor = (match.index ?? 0) + match[0].length
  }
  kept.push(line.slice(cursor))
  return { kept, cjk }
}

/**
 * Rebuilds a line with translated segments (`null` = failed).
 *
 * @returns `null` when it had segments and all failed; a failed segment of a
 * partly translated line stays in its original text
 */
export const recomposeLine = (
  parts: LineParts,
  translated: (string | null)[]
): string | null => {
  if (parts.cjk.length === 0) return parts.kept.join('')
  if (translated.every((text) => text === null)) return null
  return parts.kept
    .map((kept, index) =>
      index < parts.cjk.length
        ? `${kept}${translated[index] ?? parts.cjk[index]}`
        : kept
    )
    .join('')
}
