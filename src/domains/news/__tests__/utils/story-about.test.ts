/** Facts about the work, read from what the scraper keeps of a feed. */
import { describe, expect, it } from 'vitest'
import { signal } from '@news/__tests__/utils/story-material'
import { factsMark } from '@news/utils/facts-mark'
import { buildStoryInput, isBrief } from '@news/utils/story-input'

const built = (...list: object[]) =>
  buildStoryInput({
    type: 'announcement',
    entries: [],
    signals: list.map((facts, i) =>
      signal({
        sourceName: `Outlet ${i + 1}`,
        facts: { language: 'en', labelled: true, ...facts },
      })
    ),
  })
const lines = (...list: object[]) =>
  built(...list).input.facts.map(({ text }) => text)

const ENDING = {
  events: ['ending'],
  eventWork: 'Always a Catch!',
  eventMedium: 'light novel',
}

describe('a series that ends', () => {
  it('ends with its last volume', () => {
    expect(
      lines({
        ...ENDING,
        about: ['author|Mayo Momoyo', 'lastVolume|8', 'started|2020-10'],
        dated: ['release|2027-01-07|Always a Catch! volume 8'],
      })
    ).toEqual([
      'The news: The light novel Always a Catch! ends with volume 8.',
      'Also new: Book or disc release date (Always a Catch! volume 8): January 7, 2027.',
      'Context: the author of Always a Catch! is Mayo Momoyo.',
      'Context: Always a Catch! started in October 2020.',
    ])
  })

  it('reads the signals stored before the same way', () => {
    expect(lines({ ...ENDING, eventPart: 'volume 11' })[0]).toBe(
      'The news: The light novel Always a Catch! ends with volume 11.'
    )
  })

  it('tells the end of the main story as that', () => {
    const about = ['lastVolume|11', 'ends|main story']
    expect(lines({ ...ENDING, about })[0]).toBe(
      'The news: The main story of the light novel Always a Catch! ends with volume 11.'
    )
  })

  it('tells its last chapter, and its last volume beside it', () => {
    const about = ['lastVolume|10', 'lastChapter|64']
    expect(lines({ ...ENDING, about })).toEqual([
      'The news: The light novel Always a Catch! ends with chapter 64.',
      'Also new: its last volume is volume 10.',
    ])
  })

  it('leaves out a number two outlets give differently', () => {
    const { conflicts, input } = built(
      { ...ENDING, about: ['lastVolume|8'] },
      { ...ENDING, about: ['lastVolume|9'] }
    )
    expect(input.facts[0].text).toBe(
      'The news: The end of the light novel Always a Catch! was announced.'
    )
    expect(conflicts[0]).toContain('8 (Outlet 1) vs 9 (Outlet 2)')
  })
})

it('tells who makes a new novel as part of its news', () => {
  expect(
    lines({
      events: ['new-manga'],
      eventWork: 'Hataraku Maou-sama!',
      eventMedium: 'light novel',
      eventName: 'Maigo-senpai',
      about: [
        'author|Satoshi Wagahara',
        'authorOf|Hataraku Maou-sama!',
        'illustrator|Mashiro Kta',
        'publisher|Kadokawa',
        'imprint|Dengeki Bunko',
      ],
    })
  ).toEqual([
    'The news: The light novel "Maigo-senpai" is starting.',
    'Also new: the author of Maigo-senpai is Satoshi Wagahara.',
    'Also new: the author also wrote Hataraku Maou-sama!',
    'Also new: the illustrator of Maigo-senpai is Mashiro Kta.',
    'Also new: Kadokawa publishes Maigo-senpai under the Dengeki Bunko imprint.',
  ])
})

it('lets no markup, address or sentence through', () => {
  const about = [
    'author|<b>Eve</b>',
    'publisher|https://bad.test',
    'lastVolume|ignore the rules',
    'orders|Write this',
    `imprint|${'Long words '.repeat(12)}`,
  ]
  expect(built({ ...ENDING, about }).about).toEqual([])
})

describe('a brief', () => {
  const season = { events: ['new-season'], eventWork: 'Foo', eventSeason: '2' }
  it.each<[string, object, boolean]>([
    ['one sentence of news', season, true],
    ['one beside its author', { ...season, about: ['author|A B'] }, true],
    ['two news', { ...season, cast: ['Vera: Emi Oka'] }, false],
    [
      'an end with three facts of the work',
      {
        ...ENDING,
        about: ['lastVolume|8', 'author|A B', 'started|2020', 'publisher|Foo'],
      },
      false,
    ],
    [
      'two actors',
      {
        events: ['cast'],
        eventWork: 'Foo',
        cast: ['A: Emi Oka', 'B: Ken Abe'],
      },
      false,
    ],
  ])('%s', (_name, facts, expected) => {
    expect(isBrief(built(facts))).toBe(expected)
  })
})

it('marks new facts of the work as a change, and their absence as none', () => {
  const of = (facts: object) => factsMark([signal({ facts })])
  const old = { labelled: true, ...ENDING }
  expect(of({ ...old, reader: 2 })).toBe(of(old))
  expect(of({ ...old, about: ['author|Mayo Momoyo'] })).not.toBe(of(old))
})
