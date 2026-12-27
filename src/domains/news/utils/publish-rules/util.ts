/**
 * What may not be published. Pure.
 *
 * @module domains/news/utils/publish-rules/util
 */
import type { NewsBlock } from '@news/types'
import { PLACEHOLDER_TEXT } from '@news/utils/news-placeholder'

export interface Publishable {
  title: string
  body: NewsBlock[]
  language: string
  isAdult: boolean
}

export const publishBlocker = ({
  title,
  body,
  language,
  isAdult,
}: Publishable): 'empty' | 'language' | 'adult' | null => {
  const hasText = body.some(
    (block) =>
      block.type === 'paragraph' &&
      block.text.trim() &&
      block.text.trim() !== PLACEHOLDER_TEXT
  )
  if (!title.trim() || !hasText) return 'empty'
  if (language !== 'en') return 'language'
  return isAdult ? 'adult' : null
}
