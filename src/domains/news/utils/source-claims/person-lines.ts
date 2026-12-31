/**
 * What the claims, the news lines and the catalog lines say of one person,
 * each piece with the words that tie it to that person alone.
 *
 * @module domains/news/utils/source-claims/person-lines
 */
import { claimText } from '@news/utils/story-input/claim-text'
import { without } from './strip'
import type { Told } from './supported'
import { PREMISE_LINE, titlesOf } from './titles'
import { CONTEXT } from './vocabulary'
import { holds } from './words'

/** Our own label says nothing of anybody, its "not news" least of all. */
const LABEL =
  /^(?:the news|also new|context|detail|known before, not news): (?:the news: )?/i
/** Between two people, never inside `(Color Key, Color Design)`. */
const BETWEEN = /(?:[,;]|\band\b)(?![^(]*\))/

/** `Author of Foo: A, B.` says of B that he is an author too. */
const pieces = (text: string): string[] => {
  const at = text.lastIndexOf(': ')
  const label = at < 0 ? '' : text.slice(0, at + 2)
  return text
    .slice(label.length)
    .split(BETWEEN)
    .map((piece) => `${label}${piece}`)
}

export interface PersonLines {
  /** Without the titles, which back no word. */
  linesOf: (name: string) => string[]
  isClaimed: (name: string) => boolean
  /** By a new claim or a line of the news. */
  isNew: (name: string) => boolean
}

export const personLines = (story: Told): PersonLines => {
  const { facts = [], catalog = [] } = story.input ?? {}
  const claims = story.claims
    .filter(({ novelty }) => novelty !== 'unknown')
    .map(claimText)
  const given = [...facts, ...catalog]
    .filter(({ text }) => !PREMISE_LINE.test(text))
    .flatMap(({ text }) => pieces(text.replace(LABEL, '')))
  const news = [
    ...story.claims.filter(({ novelty }) => novelty === 'new').map(claimText),
    ...facts.flatMap(({ text }) => (CONTEXT.test(text) ? [] : [text])),
    story.announcedBy ?? '',
  ]
  const titles = titlesOf(story)
  const all = [...claims, ...given].map((line) => ({
    line,
    bare: without(line, titles),
  }))
  return {
    linesOf: (name) =>
      all.filter(({ line }) => holds(line, name)).map(({ bare }) => bare),
    isNew: (name) => news.some((text) => holds(text, name)),
    isClaimed: (name) =>
      [...claims, story.announcedBy ?? ''].some((text) => holds(text, name)),
  }
}
