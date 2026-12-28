/**
 * The doubts of an article after a reading of some of its sentences: what was
 * said of those is replaced, everything else stays. Pure.
 *
 * @module domains/news/services/composer/text-marks
 */
import type { Doubt } from '@news/utils/news-doubts'
import type { Verdicts } from './verdicts'

const OF_A_READING = new Set(['unsupported', 'reading'])

/**
 * @param read - Targets a reader answered about; the rest stay not checked
 * @param targets - All that were asked about
 */
export const marksAfter = (
  doubts: Doubt[],
  read: string[],
  targets: string[],
  { reading, unsupported }: Pick<Verdicts, 'reading' | 'unsupported'>
): Doubt[] => {
  const answered = new Set(read)
  const isAll = read.length === targets.length
  const stays = doubts.filter(({ code, quote }) => {
    if (code === 'no-reading') return !isAll
    return !(OF_A_READING.has(code) && quote && answered.has(quote))
  })
  const findings = reading.status === 'read' ? reading.findings : []
  return [
    ...stays,
    ...findings.flatMap(({ kind, quote, reason }) =>
      answered.has(quote)
        ? [{ code: 'reading' as const, kind, quote, detail: reason }]
        : []
    ),
    ...unsupported.flatMap((one) =>
      answered.has(one.quote) ? [{ code: 'unsupported' as const, ...one }] : []
    ),
  ]
}
