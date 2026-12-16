/**
 * Constants of the `about` text parser.
 *
 * @module domains/people/utils/about-facts/constants
 */

/**
 * Longest label of a `Key: value` line: longer text before a colon is a
 * sentence, not a fact.
 */
export const FACT_LABEL_MAX_LENGTH = 30

/** Most words of a fact label. */
export const FACT_LABEL_MAX_WORDS = 3

/** Longest value of a fact line; longer lines are prose. */
export const FACT_VALUE_MAX_LENGTH = 120

/**
 * Labels of the social and contact lines MAL appends to a person's biography
 * (`Twitter: @handle`); they are not facts to show.
 */
export const SOCIAL_FACT_LABELS = [
  'profile',
  'website',
  'official website',
  'blog',
  'twitter',
  'x',
  'instagram',
  'youtube',
  'facebook',
  'tiktok',
  'pixiv',
  'line',
  'weibo',
] as const
