/**
 * A sentence without the words that count time from the day of writing: the
 * fact stays, and no date is put in their place. Pure.
 *
 * @module domains/news/utils/source-claims/timeless
 */
const AS_OF =
  /\b(?:as of )(?:today|now|right now|this (?:week|month|season|year)),? ?/gi
const ADVERB =
  /,? ?\b(?:currently|recently|soon|right now|today|tonight|yesterday|tomorrow)\b(?!['’])/gi
/** Only where it closes a clause: `this season follows` is a subject. */
const PERIOD = new RegExp(
  [
    String.raw`,? ?\b(?:(?:earlier|later|in|during) )?(?:this|next|`,
    String.raw`last) (?:week(?:end)?|month|year|season|spring|summer|fall|`,
    String.raw`autumn|winter)\b(?=[.,;!?]|$)`,
  ].join(''),
  'gi'
)
const NOW = /\bnow (?=(?:airing|streaming|continu\w*|available|playing)\b)/gi
/** What needed the words that went. */
const BROKEN = new RegExp(
  [
    String.raw`\b(?:coming|as|of|since|until|by|for|in|on|from|to|than|the|an?|`,
    String.raw`is|are|was|were|and|or|will|opens?|airs?|starts?|begins?|`,
    String.raw`returns?|arrives?)\s*[.,;!?]`,
  ].join(''),
  'i'
)
const MIN_WORDS = 4

/** @returns The sentence that is left, or `null` when it does not stand */
export const withoutTime = (text: string): string | null => {
  const left = text
    .replace(AS_OF, '')
    .replace(ADVERB, '')
    .replace(PERIOD, '')
    .replace(NOW, '')
    .replace(/^[\s,]+/, '')
    .replace(/(?<!\s)\s+([.,;!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim()
  const isWhole = left.split(' ').length >= MIN_WORDS && !BROKEN.test(left)
  if (!isWhole || left === text) return null
  return left.charAt(0).toUpperCase() + left.slice(1)
}
