/**
 * @module domains/music/services/music-lyrics/lrc-parser
 * @remarks Pure LRC parsing. Metadata tags (`[ar:]`) and untimed text are ignored.
 */

/** A timed lyric line. */
export interface LrcLine {
  timeMs: number
  text: string
  translation?: string
}

/** Credit rows some providers put on the timeline (`作词 : x`, `Composer: x`). */
const CREDIT =
  /^(?:作词|作詞|作曲|编曲|編曲|词|詞|曲|歌|Lyrics|Composer|Arranger|Music|Words)\s*[:：]/i

const TIMESTAMP = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g

const toMs = (minutes: string, seconds: string, fraction?: string): number => {
  const fractionMs = fraction ? Math.round(Number(`0.${fraction}`) * 1000) : 0
  return Number(minutes) * 60_000 + Number(seconds) * 1000 + fractionMs
}

/**
 * Parses LRC text into timed lines sorted by time.
 *
 * @param lrc - LRC body (`[mm:ss.xx]text`, several timestamps per line allowed)
 * @returns Timed lines; empty when the text carries no timestamps
 */
export const parseLrc = (lrc: string): LrcLine[] => {
  const lines: LrcLine[] = []
  for (const rawLine of lrc.split(/\r?\n/)) {
    const stamps = [...rawLine.matchAll(TIMESTAMP)]
    if (stamps.length === 0) continue
    const text = rawLine.replace(TIMESTAMP, '').trim()
    if (!text || CREDIT.test(text)) continue
    for (const [, minutes, seconds, fraction] of stamps) {
      lines.push({ timeMs: toMs(minutes, seconds, fraction), text })
    }
  }
  return lines.toSorted((a, b) => a.timeMs - b.timeMs)
}

/**
 * Attaches translation lines to the main lines with the same `timeMs`.
 *
 * @param lines - Original timed lines
 * @param translation - Translation timed lines
 */
export const mergeTranslation = (
  lines: LrcLine[],
  translation: LrcLine[]
): LrcLine[] => {
  const byTime = new Map(translation.map((line) => [line.timeMs, line.text]))
  return lines.map((line) => {
    const translated = byTime.get(line.timeMs)
    return translated ? { ...line, translation: translated } : line
  })
}
