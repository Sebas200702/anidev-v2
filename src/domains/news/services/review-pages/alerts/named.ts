/**
 * The sentence that names a person the sources call dead.
 *
 * @module domains/news/services/review-pages/alerts/named
 */
import type { Doubt } from '@news/utils/news-doubts'
import { deceasedNames } from '@news/utils/news-doubts/labels'
import type { Field } from '@news/utils/review-doubts'
import { type Place, placer } from './place'

/** The text first, the headline and summary after it. */
export const namedIn = (doubt: Doubt, fields: Field[]): Place[] => {
  const body = fields.filter(
    ({ key }) => key !== 'title' && key !== 'standfirst'
  )
  const find = placer([...body, ...fields], [])
  return deceasedNames(doubt).flatMap((name) => {
    const found =
      find({ code: 'deceased', quote: name }) ??
      find({ code: 'deceased', quote: name.split(' ').at(-1) })
    return found ? [found] : []
  })
}
