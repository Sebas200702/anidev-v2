/**
 * Whether a text tells of a death, an illness, violence or conduct of somebody
 * real, or of such an event. Backed by a page or not: nobody would review it.
 * What is neither a title nor the plot, of our premise or of a page, counts.
 * Pure.
 *
 * @module domains/news/utils/support/sensitive
 */
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { barerOf, isGraveText } from '@news/utils/source-claims/grave'
import { peopleReader } from '@news/utils/source-claims/names'
import { PERSON_PRONOUN } from '@news/utils/source-claims/stands-words'
import { without } from '@news/utils/source-claims/strip'
import type { Told } from '@news/utils/source-claims/supported'
import { otherTitles } from './other-titles'
import { POINTED } from './frame'
import { pagePlotReader } from './page-plot'
import { gravePlotReader } from './plot'

/** He of a sentence is whoever the one before told of. */
const LEANS = /^\W*(?:he|she|his|her|they|their)\b/i

/**
 * @param texts - Whole: a headline, a summary, a paragraph
 * @param given - The pages: the plot they tell, and their words in lower case
 * @returns The first such sentence, or `null`
 */
export const sensitiveIn = (
  texts: readonly string[],
  story: Told,
  given: readonly string[] = [],
  /** Headlines capitalize words that name nobody. */
  isTitle = false
): string | null => {
  const bare = barerOf(story)
  const titlesIn = otherTitles(story)
  const isPlot = gravePlotReader(story)
  const peopleIn = peopleReader(story, given, isTitle)
  const onPage = pagePlotReader(story, given, peopleIn)
  for (const text of texts) {
    let wasPlot = false
    for (const piece of piecesOf([text])) {
      const said = bare(isTitle ? piece : without(piece, titlesIn(piece)))
      const { isStranger, isPagePlot } = onPage(said, peopleIn(piece))
      const isNobody = !isStranger
      const isTold: boolean =
        isNobody &&
        (isPlot(said) || isPagePlot) &&
        (wasPlot || !LEANS.test(piece))
      // The hiatus of a work is nobody's grave news.
      const isOfWork =
        isNobody && !POINTED.test(said) && !PERSON_PRONOUN.test(said)
      const read = isOfWork ? said.replace(/hiatus/gi, ' ') : said
      if (!isTold && isGraveText(read)) return piece
      wasPlot = isTold
    }
  }
  return null
}
