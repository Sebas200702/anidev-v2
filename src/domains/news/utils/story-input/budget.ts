/**
 * The writer reads about 2,000 tokens of facts at most: news first, then the
 * catalog, each cut from the end.
 *
 * @module domains/news/utils/story-input/budget
 */
/** 2,000 tokens at 3 bytes each. */
const MAX_BYTES = 6000
const MAX_LINES = 40

export const withinBudget = (news: string[], catalog: string[]) => {
  let used = 0
  const take = (prefix: string, texts: string[]) => {
    const kept: { id: string; text: string }[] = []
    for (const text of texts.slice(0, MAX_LINES)) {
      const id = `${prefix}${kept.length + 1}`
      const size = Buffer.byteLength(`${id} ${text}\n`)
      if (used + size > MAX_BYTES) break
      used += size
      kept.push({ id, text })
    }
    return kept
  }
  const facts = take('f', news)
  return { facts, catalog: take('c', catalog) }
}
