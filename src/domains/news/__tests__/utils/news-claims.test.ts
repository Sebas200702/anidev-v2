/**
 * The labelled set, from the facts the scraper reads to the decision to
 * publish. Its pages and sentences are invented and live in the scraper.
 */
import { describe, expect, it } from 'vitest'
import cases from '@news/__tests__/fixtures/news-claims.json'
import { newsDoubts } from '@news/utils/news-doubts'
import { templateDraft } from '@news/utils/news-template'
import {
  buildStoryInput,
  type CatalogContext,
  type StoryInput,
} from '@news/utils/story-input'
import { material } from './story-material'

type Case = (typeof cases)[number]

const contextOf = ({ catalog }: Case): CatalogContext | null => {
  if (!catalog) return null
  const { title, format, studio, premiere, status, cast } = catalog
  const entry = { title, from: premiere, episodes: null }
  return {
    name: title,
    format,
    studios: studio ? [studio] : [],
    source: null,
    sourceTitle: null,
    genres: [],
    themes: [],
    demographics: [],
    previous: status === 'finished' ? [entry] : [],
    announced: status === 'upcoming' ? entry : null,
    cast,
    staff: [],
    holds: {
      status: status as CatalogContext['holds']['status'],
      titles: [title],
      cast: cast.map(({ character, actor }) => `${character}: ${actor}`),
      songs: catalog.songs,
      trailerId: null,
    },
  }
}

/** Everything but the claims is in order. */
const doubtsOf = (story: StoryInput) => {
  const draft = templateDraft(story)
  if (!draft) return ['no-facts']
  return newsDoubts({
    draft: {
      ...draft,
      composedBy: 'model',
      // One is written from whatever else the story has.
      standfirst: draft.standfirst || 'What the news is about.',
      body: [
        ...draft.body,
        { type: 'artwork', mediaId: 1, place: 'opening' as const },
      ],
    },
    type: 'announcement',
    events: story.events,
    language: 'en',
    hasSureMain: true,
    isAdult: false,
    main: story.main,
    reading: { status: 'read', findings: [] },
    isStillShown: true,
    hasFailed: false,
    isAutoOn: true,
    publishedToday: 0,
  }).map(({ code }) => code)
}

/** True stories that still wait for a person: only one outlet was read. */
const WAITING = [
  'h01-ending-beside-opening',
  'h07-real-spinoff-spanish',
  'h08-catalog-end-date-differs',
  'h14-ordinary-netflix-stream',
  'h16-ordinary-opening-theme',
]

describe('the labelled set', () => {
  it.each(cases.map((one) => [one.id, one] as const))('%s', (id, one) => {
    const [entry] = material().entries
    const story = buildStoryInput(
      material({
        signals: one.signals.map((signal) => ({ ...signal, title: 'T' })),
        entries: [{ ...entry, context: contextOf(one) }],
      })
    )
    const told = [...story.input.facts, ...story.input.catalog]
      .map(({ text }) => text)
      .filter((text) => !text.startsWith('Known before'))
    for (const wrong of one.expect.never) {
      expect(told.filter((text) => new RegExp(wrong, 'i').test(text))).toEqual(
        []
      )
    }
    const isPublished = doubtsOf(story).length === 0
    expect(isPublished).toBe(one.expect.publish && !WAITING.includes(id))
  })
})
