/**
 * An article written from its pages: each paragraph against the places it
 * names, the head against everything the writer was given.
 *
 * @module domains/news/mappers/news-draft/page-check
 */
import type { NewsArticle, NewsWriterInput } from '@ai/agents'
import {
  checkNewsDraft,
  type DraftWarning,
} from '@ai/agents/news-writer/check-draft'
import type { SourcePage } from '@ai/tools'

/** `S1P2` for a paragraph, `C1` for a catalog line. */
const placesOf = (
  pages: readonly SourcePage[],
  catalog: readonly { text: string }[]
) =>
  new Map<string, string>([
    ...pages.flatMap(({ number, paragraphs }) =>
      paragraphs.map((text, at) => [`S${number}P${at + 1}`, text] as const)
    ),
    ...catalog.map(({ text }, at) => [`C${at + 1}`, text] as const),
  ])

/** Lengths and ranks: a fact of their own, so a place has to give them. */
const INFLATED =
  /\b(?:brief|short|lengthy|long-awaited|major|biggest|first-ever|acclaimed|popular|beloved|veteran|hit)\b/gi

const inflatedIn = (
  text: string,
  given: [string, string][],
  paragraph: DraftWarning['paragraph']
): DraftWarning[] => {
  const all = given.map(([, line]) => line).join(' ')
  return (text.match(INFLATED) ?? [])
    .filter((word) => !new RegExp(String.raw`\b${word}\b`, 'i').test(all))
    .map((word) => ({ paragraph, kind: 'phrase', text: word }))
}

const inputOf = (language: 'es' | 'en', places: [string, string][]) => ({
  storyType: 'other' as const,
  language,
  facts: places.map(([id, text]) => ({ id, text })),
  catalog: [],
  sources: [],
})

/** @param article - Its `factIds` are the places each paragraph names */
export const checkPageArticle = (
  { language }: Pick<NewsWriterInput, 'language'>,
  pages: readonly SourcePage[],
  catalog: readonly { text: string }[],
  article: NewsArticle
): DraftWarning[] => {
  const places = placesOf(pages, catalog)
  const head = checkNewsDraft(inputOf(language, [...places]), article).filter(
    ({ paragraph }) => typeof paragraph !== 'number'
  )
  const body = article.body.flatMap((part, paragraph) => {
    const cited = part.factIds.flatMap((id): [string, string][] => {
      const text = places.get(id)
      return text ? [[id, text]] : []
    })
    const found = checkNewsDraft(inputOf(language, cited), {
      ...article,
      body: [part],
    })
      .filter((warning) => warning.paragraph === 0)
      .map((warning) => ({ ...warning, paragraph }))
    // Every place it names is made up: nothing backs it.
    const isBare = part.factIds.length > 0 && cited.length === 0
    return isBare
      ? [...found, { paragraph, kind: 'no-fact' as const, text: '' }]
      : found
  })
  const given = [...places]
  return [
    ...head,
    ...inflatedIn(article.headline, given, 'headline'),
    ...inflatedIn(article.standfirst, given, 'standfirst'),
    ...article.body.flatMap(({ text }, paragraph) =>
      inflatedIn(text, given, paragraph)
    ),
    ...body,
  ]
}
