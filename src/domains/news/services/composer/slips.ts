/**
 * The finder of problems, also telling what the pages do not bear.
 *
 * @module domains/news/services/composer/slips
 */
import { slipIn } from '@news/utils/fact-slips'
import type { Problem, problemFinder } from './problems'

type Finder = ReturnType<typeof problemFinder>

export const withSlips =
  (finder: Finder, dated: readonly string[]): Finder =>
  (sentence, before, isTitle) => {
    const slip = slipIn(sentence, dated)
    const found = finder(sentence, before, isTitle)
    if (!slip) return found
    const reasons = [`${slip}: say only what its facts say, or return ""`]
    if (!found) return { reasons, facts: dated.slice(0, 6), held: [] }
    return { ...found, reasons: [...found.reasons, ...reasons] }
  }
