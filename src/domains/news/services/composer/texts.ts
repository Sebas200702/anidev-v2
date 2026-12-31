/**
 * Every text of a draft that a reader answers about. Pure.
 *
 * @module domains/news/services/composer/texts
 */
import type { NewsDraft } from '@news/types'

export const textsOf = ({
  title,
  standfirst,
  body,
}: Pick<NewsDraft, 'title' | 'standfirst' | 'body'>) => [
  title,
  standfirst,
  ...body.flatMap((block) => {
    if (block.type === 'list') return block.items
    return block.type === 'paragraph' || block.type === 'heading'
      ? [block.text]
      : []
  }),
]
