/**
 * Whether a sentence calls somebody by a part of a name that only a cut
 * sentence gave whole: without that one nobody knows who it is. Pure.
 *
 * @module domains/news/utils/prune-draft/introduced
 */
const FULL = /\p{Lu}[\p{L}\p{M}'’-]+(?: \p{Lu}[\p{L}\p{M}'’-]+)+/gu
const WORD = /\p{Lu}[\p{L}\p{M}'’-]+/gu

const partsOf = (name: string) => name.replace(/['’]s$/, '').split(' ')
const wordsIn = (text: string) =>
  (text.match(WORD) ?? []).map((word) => word.replace(/['’]s$/, ''))

/**
 * @param fallen - The sentences cut so far
 * @param kept - What still stands before it, the headline included
 * @param known - Names of the work: they need no introduction
 */
export const losesItsName = (
  sentence: string,
  fallen: readonly string[],
  kept: readonly string[],
  known: readonly string[]
): boolean => {
  const said = new Set(wordsIn(sentence))
  const given = new Set([...kept, ...known].flatMap(wordsIn))
  return fallen
    .flatMap((text) => text.match(FULL) ?? [])
    .map(partsOf)
    .some((parts) => {
      const used = parts.filter((part) => said.has(part))
      return (
        used.length > 0 &&
        used.length < parts.length &&
        !used.some((part) => given.has(part))
      )
    })
}
