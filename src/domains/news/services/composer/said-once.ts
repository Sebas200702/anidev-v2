/**
 * A model's judged draft without its repeated sentences, and without the
 * doubts that quoted them.
 *
 * @module domains/news/services/composer/said-once
 */
import { withoutRepeatedSentences } from '@news/utils/headline-repeats'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import type { Judged } from './read-whole'
import { textsOf } from './texts'

export const saidOnce = (judged: Judged): Judged => {
  const { draft: was, reading, unsupported } = judged
  if (was.composedBy !== 'model') return judged
  const draft = withoutRepeatedSentences(was)
  if (draft === was) return judged
  const now = new Set(piecesOf(textsOf(draft)))
  const gone = new Set(piecesOf(textsOf(was)).filter((one) => !now.has(one)))
  const isLeft = ({ quote }: { quote: string }) => !gone.has(quote)
  return {
    ...judged,
    draft,
    unsupported: unsupported.filter(isLeft),
    reading:
      reading.status === 'read'
        ? { ...reading, findings: reading.findings.filter(isLeft) }
        : reading,
  }
}
