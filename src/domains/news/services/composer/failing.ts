/**
 * The sentences of a read draft that may not stand as they are, each with what
 * the editor is told of it. Pure.
 *
 * @module domains/news/services/composer/failing
 */
import type { NewsDraft } from '@news/types'
import { COPIED } from './problems'
import type { Failing } from './repair'
import { markedIn } from './trimmed'
import type { Verdicts } from './verdicts'

const REASONS: Record<string, string> = {
  copied: `${COPIED}: say it in another order and with other verbs`,
  time: 'counts time from today: drop the time phrase, add no date',
  leans: 'speaks of a sentence that was removed: name what it speaks of',
}

export const failingIn = (
  draft: NewsDraft,
  { reading, unsupported }: Pick<Verdicts, 'reading' | 'unsupported'>,
  mayPublish: boolean
): Failing[] => {
  const findings = reading.status === 'read' ? reading.findings : []
  const kinds = new Map(draft.checkFlags.map(({ text, kind }) => [text, kind]))
  const quotes = [
    ...findings.map(({ quote }) => quote),
    // Found with a detail is right as it is, unless it is to publish itself.
    ...unsupported.flatMap(({ quote, kind }) =>
      mayPublish || !kind?.startsWith('found-') ? [quote] : []
    ),
  ]
  const wrong = new Set(quotes)
  return [...new Set([...quotes, ...markedIn(draft)])].map((quote) => {
    const reason = REASONS[kinds.get(quote) ?? '']
    return {
      quote,
      ...(reason && { reason }),
      isWrong: wrong.has(quote),
    }
  })
}
