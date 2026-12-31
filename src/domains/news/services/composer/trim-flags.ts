/**
 * What a trimmed article tells its reviewer: what it lost, and which of its
 * sentences are still to be reworded.
 *
 * @module domains/news/services/composer/trim-flags
 */
import type { NewsCheckFlag } from '@news/types'
import type { MarkReason } from './unfit'

const LOST_MAIN =
  'The sentence that told the main claim was cut, and no other tells it'
const POOR =
  'Much of the text was cut because the sources or our catalog deny it'

interface Left {
  /** Dates of a premiere no source gives. */
  dates: ReadonlySet<string>
  marked: ReadonlyMap<string, MarkReason>
  isMainCut: boolean
  isPoor: boolean
}

export const trimFlags = ({
  dates,
  marked,
  isMainCut,
  isPoor,
}: Left): NewsCheckFlag[] => {
  const flag = (kind: NewsCheckFlag['kind'], text: string) => ({
    kind,
    text,
    block: null,
  })
  const lost = isMainCut ? LOST_MAIN : isPoor && POOR
  return [
    ...[...dates].map((text) => flag('date', text)),
    ...(lost ? [flag('no-fact', lost)] : []),
    ...[...marked].map(([text, reason]) => flag(reason, text)),
  ]
}
