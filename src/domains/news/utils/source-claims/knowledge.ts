/**
 * Which words of a sentence something given stands behind.
 *
 * @module domains/news/utils/source-claims/knowledge
 */
import { claimText } from '@news/utils/story-input/claim-text'
import { ordinaryWords } from './ordinary'
import { without } from './strip'
import { besides, seasonNames, termsOf, type Told } from './supported'
import { titlesOf } from './titles'
import { COMMON, CONTEXT } from './vocabulary'
import { wordsOf } from './words'

const CAPITAL = /\p{Lu}[\p{L}\p{M}\d]*/gu

const wordSet = (texts: (string | null)[]) =>
  new Set(texts.flatMap((text) => wordsOf(text ?? '')))

export const namesIn = (text: string) =>
  (text.match(CAPITAL) ?? [])
    .flatMap(wordsOf)
    .filter((word) => !COMMON.has(word))

/** A paragraph of a page backs like a line of background. */
export const knowledge = (story: Told, pages: readonly string[]) => {
  const { facts = [], catalog = [] } = story.input ?? {}
  const lines = facts.map(({ text }) => text)
  const news = lines.filter((text) => !CONTEXT.test(text))
  const context = [
    ...lines.filter((text) => CONTEXT.test(text)),
    ...catalog.map(({ text }) => text),
    // Whoever an older claim names may open a sentence.
    ...story.claims.filter((c) => c.novelty !== 'new').map(claimText),
    ...pages,
  ]
  const claims = story.claims.filter(({ novelty }) => novelty === 'new')
  const titles = titlesOf(story)
  const names = [...titles, story.licensor, story.announcedBy]
  const values = claims.flatMap((claim) => [
    ...termsOf(claim),
    ...besides(claim),
  ])
  const fresh = wordSet([...names, ...values, ...news])
  const songs = claims.flatMap((c) => (c.kind === 'song' ? [c.song] : []))
  const backed = new Set([
    ...ordinaryWords({
      events: story.events,
      claims: claims.filter(({ kind }) => kind !== 'song'),
    }),
    ...wordSet([
      ...news.map((text) => without(text, titles)),
      ...seasonNames(story.season),
      story.relation,
    ]),
  ])
  return {
    fresh,
    backed,
    songs,
    /** Titles hold any word: "Death Note" tells of no death. */
    titles,
    context: context.map((text) => ({
      said: wordSet([without(text, titles)]),
      names: wordSet([text]),
    })),
    any: new Set([...fresh, ...wordSet(context)]),
  }
}
export type Knowledge = ReturnType<typeof knowledge>
