/**
 * A catalog line that says what a news line says is not sent again.
 *
 * @module domains/news/utils/story-input/repeated
 */
import { holds, wordsOf } from '@news/utils/source-claims/words'
import { PREMISE } from './premise'

/** One word proves little: the line's first word has to be there too. */
const isSaid = (line: string, news: string[]) => {
  const at = line.indexOf(': ')
  if (at < 0 || line.startsWith(PREMISE)) return false
  const value = line.slice(at + 2).replace(/\.$/, '')
  const [first] = wordsOf(line)
  const isShort = wordsOf(value).length < 2
  return news.some(
    (fact) => holds(fact, value) && (!isShort || holds(fact, first))
  )
}

export const unsaid = (catalog: string[], news: string[]): string[] =>
  catalog.filter((line) => !isSaid(line, news))
