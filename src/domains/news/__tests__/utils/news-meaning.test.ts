import { checkNewsDraft } from '@ai/agents/news-writer/check-draft'
/** Failures of the first real trial, with invented sentences. */
import { describe, expect, it } from 'vitest'
import { signal } from '@news/__tests__/utils/story-material'
import { headlineDoubts } from '@news/utils/headline-support'
import { meaningFlags } from '@news/utils/news-meaning'
import { templateDraft } from '@news/utils/news-template'
import {
  buildStoryInput,
  hasKeyFact,
  mergeFacts,
} from '@news/utils/story-input'
import type { NewsDraft } from '@news/types'

const facts = (over: object) => ({ language: 'en', ...over })
const story = {
  season: '2',
  headlines: [],
  sourceNames: ['MyAnimeList'],
  input: { catalog: [] } as never,
  dates: [
    { role: 'premiere' as const, value: '2027', subject: 'Foo season 2' },
    {
      role: 'announcement' as const,
      value: '--12-23',
      subject: 'Foo season 2',
    },
  ],
}
const flags = (text: string) =>
  meaningFlags(story, text, 0).map((flag) => flag.text)

describe('meaningFlags', () => {
  it.each([
    'Season 2 premieres in 2027.',
    'The second season was announced on December 23.',
    'Foo returns with a 2nd season.',
  ])('accepts "%s"', (text) => {
    expect(flags(text)).toEqual([])
  })

  it.each([
    ['Season 2 premieres on January 5, 2027.', 'January 5, 2027'],
    ['It premieres on December 23.', 'December 23'],
    ['A trailer was released on April 28, 2027.', 'April 28, 2027'],
    ['The announcement was on December 23, 2026.', 'December 23, 2026'],
    ['Season 2 arrives in spring 2027.', 'spring 2027'],
    ['Season 3 premieres in 2027.', 'Season 3'],
    ['MyAnimeList announced the news.', 'MyAnimeList'],
  ])('doubts "%s"', (text, quote) => {
    expect(flags(text)).toContain(quote)
  })
})

describe('the key fact', () => {
  const read = (over: object) => mergeFacts([signal({ facts: facts(over) })])

  it.each<[string, object, boolean]>([
    ['no event (an old signal)', { dates: ['2027'] }, false],
    ['a new title without the name', { events: ['new-title'] }, false],
    [
      'a new title',
      { events: ['new-title', 'trailer'], eventName: 'Foo F' },
      true,
    ],
    ['cast without names', { events: ['cast'] }, false],
    ['a premiere without its date', { events: ['premiere'] }, false],
    ['a new season', { events: ['new-season'], eventSeason: '3' }, true],
  ])('%s', (_name, over, expected) => {
    expect(hasKeyFact(read({ eventWork: 'Foo', ...over }))).toBe(expected)
  })

  it('tells the writer the news, its subject and the announcer', () => {
    const { input } = buildStoryInput({
      type: 'announcement',
      entries: [],
      signals: [
        signal({
          sourceName: 'MyAnimeList',
          facts: facts({
            events: ['new-season'],
            eventWork: 'Foo',
            eventSeason: '2',
            announcedBy: 'Good Smile Company',
          }),
        }),
      ],
    })
    const texts = input.facts.map((fact) => fact.text)
    expect(texts).toContain('The news: Season 2 of Foo was announced.')
    expect(texts).toContain('Announced by: Good Smile Company.')
    expect(JSON.stringify(input)).not.toContain('MyAnimeList')
  })

  it('keeps the news in the plain template', () => {
    const built = buildStoryInput({
      type: 'announcement',
      entries: [],
      signals: [
        signal({
          facts: facts({
            events: ['new-title'],
            eventWork: 'Foo',
            eventName: 'Foo F',
          }),
        }),
      ],
    })
    expect(templateDraft(built)?.body[0]).toMatchObject({
      text: 'Foo has a new title. New title: Foo F.',
    })
  })
})

/** What the draft check flags, the headline being no fact any more. */
const unsupported = (story: ReturnType<typeof buildStoryInput>, text: string) =>
  checkNewsDraft(story.input, {
    headline: 'News',
    standfirst: 'A summary.',
    body: [{ subheading: null, text, factIds: [] }],
  }).map((flag) => flag.text)

describe('headline-only support', () => {
  const built = (titles: string[]) =>
    buildStoryInput({
      type: 'announcement',
      entries: [],
      signals: titles.map((title, index) =>
        signal({
          sourceName: `Outlet ${index}`,
          title,
          facts: facts({
            events: ['new-season'],
            eventWork: 'Night Harbor',
            eventSeason: '3',
          }),
        })
      ),
    })
  const doubts = (titles: string[], text: string) =>
    headlineDoubts(built(titles), {
      title: 'News',
      standfirst: 'A summary.',
      body: [{ type: 'paragraph', text }],
    } as NewsDraft).map((doubt) => doubt.quote)
  const one = ['Night Harbor Gets 3rd Season With Zed Vanta']

  it('accepts an ordinal and the season number', () => {
    expect(doubts(one, 'This is the third season, season 3.')).toEqual([])
  })

  it('flags a name that only headlines gave', () => {
    const text = 'Fans of Zed Vanta get more.'
    expect(unsupported(built(one), text)).toContain('Zed Vanta')
  })
})
