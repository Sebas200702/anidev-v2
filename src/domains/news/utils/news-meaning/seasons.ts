/**
 * Season numbers a text names.
 *
 * @module domains/news/utils/news-meaning/seasons
 */
const ORDINALS: Record<string, string> = {
  second: '2',
  third: '3',
  fourth: '4',
  fifth: '5',
  sixth: '6',
}
const SEASON =
  /\b(?:(\d+)(?:st|nd|rd|th) (?:season|installment)|season (\d+)|(second|third|fourth|fifth|sixth) (?:season|installment)|(final) season)\b/gi

export const seasonsIn = (text: string) =>
  [...text.matchAll(SEASON)].map((match) => {
    const value = (match.slice(1).find(Boolean) ?? '').toLowerCase()
    return { season: ORDINALS[value] ?? value, text: match[0] }
  })
