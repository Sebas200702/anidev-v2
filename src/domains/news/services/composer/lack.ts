/**
 * What a reader says no paragraph holds. Models spell an empty answer out, and
 * "supported" with a word lacking would read as unclear. Pure.
 *
 * @module domains/news/services/composer/lack
 */

/** An empty lack, spelled out. */
const NOTHING =
  /^[\s"'“”.\-[\]()]*(?:none|nothing|null|n\/a|empty)?[\s"'“”.\-[\]()]*$/i

/** @returns Words it says are lacking; `none` is no word, unless we wrote it */
export const lackOf = (missing: string, sentence: string) => {
  const said = missing.trim()
  const isOurs = !!said && sentence.toLowerCase().includes(said.toLowerCase())
  return NOTHING.test(said) && !isOurs ? '' : said
}
