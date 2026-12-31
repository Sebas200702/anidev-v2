/**
 * Words that count time from today go before anybody is asked: the fact stays,
 * and no model is tempted to put a date in their place.
 *
 * @module domains/news/services/composer/timeless
 */
import type { PageArticle } from '@ai/agents/news-author'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { graveIn } from '@news/utils/source-claims/grave'
import { isWrongTime } from '@news/utils/source-claims/relative-time'
import { without } from '@news/utils/source-claims/strip'
import { withoutTime } from '@news/utils/source-claims/timeless'
import { titlesOf } from '@news/utils/source-claims/titles'
import type { StoryInput } from '@news/utils/story-input'

/** What cannot go without its sentence breaking is left for the editor. */
export const timeless = (
  story: StoryInput,
  { headline, standfirst, body }: PageArticle
): PageArticle => {
  const isWrong = (text: string) =>
    isWrongTime(without(text, titlesOf(story)), story) &&
    !graveIn([text], story).length
  const plain = (text: string) => {
    const pieces = piecesOf([text])
    const left = pieces.map((piece) => {
      const fixed = isWrong(piece) ? withoutTime(piece) : null
      return fixed && !isWrong(fixed) ? fixed : piece
    })
    return left.some((piece, at) => piece !== pieces[at])
      ? left.join(' ')
      : text
  }
  return {
    headline: plain(headline),
    standfirst: plain(standfirst),
    body: body.map((part) => ({ ...part, text: plain(part.text) })),
  }
}
