/**
 * Numbers in words, and lists that hold as many.
 *
 * @module domains/news/utils/support/counted
 */
const WORDS =
  'two three four five six seven eight nine ten eleven twelve'.split(' ')

/** `five` is 5; `0` for any other word. */
export const numberOf = (word: string): number => {
  const at = WORDS.indexOf(word.toLowerCase())
  return at < 0 ? 0 : at + 2
}

/** `Emi Oka as Vera`, or `Emi Oka (Vera)`. */
const CREDIT =
  /\p{Lu}[\p{L}\p{M}'’-]+(?: \p{Lu}[\p{L}\p{M}'’-]+)* (?:(?:as|voices|plays) |\()["“']?\p{Lu}/gu

/** Whether one of these texts lists exactly that many people with a part. */
export const isCounted = (word: string, texts: readonly string[]): boolean => {
  const wanted = numberOf(word)
  return (
    wanted > 0 &&
    texts.some((text) => (text.match(CREDIT) ?? []).length === wanted)
  )
}

/**
 * How many people a page credits one after the other, a line each: what an
 * article may sum up as `five new voices`.
 */
export const runsOf = (texts: readonly string[]): number[] => {
  const runs = [0]
  for (const text of texts) {
    if ((text.match(CREDIT) ?? []).length === 1) runs[runs.length - 1] += 1
    else if (runs.at(-1)) runs.push(0)
  }
  return runs.filter((count) => count > 1)
}
