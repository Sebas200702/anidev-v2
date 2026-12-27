/**
 * @module domains/news/utils/news-doubts/sentences
 */
const BREAK = /(?<=[.!?])\s+(?=\p{Lu}|["“'])/u

export const sentencesOf = (texts: string[]): string[] =>
  texts.flatMap((text) => text.split(BREAK)).filter((text) => text.trim())
