/** Real drafts that said what no source did. Short values of the feeds. */
import { describe, expect, it } from 'vitest'
import { deceasedDoubts, newsDoubts } from '@news/utils/news-doubts/util'
import { meaningFlags } from '@news/utils/news-meaning'
import { templateDraft } from '@news/utils/news-template'
import { factRows } from '@news/utils/review-view'
import { buildStoryInput, mergeFacts } from '@news/utils/story-input'
import { signal } from './story-material'

const input = (...facts: object[]) =>
  buildStoryInput({
    type: 'announcement',
    entries: [],
    signals: facts.map((given, index) =>
      signal({
        sourceName: `Outlet ${index}`,
        facts: { language: 'en', labelled: true, ...given },
      })
    ),
  })
const textOf = (story: ReturnType<typeof input>) => {
  const draft = templateDraft(story)
  return [
    draft?.title,
    draft?.standfirst,
    ...(draft?.body ?? []).map((block) => ('text' in block ? block.text : '')),
  ].join('\n')
}

describe('a person who died', () => {
  const conan = {
    events: ['trailer'],
    eventWork: 'Detective Conan',
    eventMedium: 'film',
    unknown: ['cast|Conan: Minami Takayama'],
    deceased: ['Wakana Yamazaki'],
  }

  it('joins nothing, even when another outlet lists the name', () => {
    const story = input(conan, {
      ...conan,
      deceased: undefined,
      cast: ['Ran Mori: Wakana Yamazaki'],
    })
    expect(
      story.claims.map((claim) => JSON.stringify(claim)).join()
    ).not.toMatch(/Yamazaki/)
    expect(textOf(story)).not.toMatch(/Yamazaki|join/)
    expect(textOf(story)).toContain('the film Detective Conan')
  })

  it('holds the story, and tells the editor why', () => {
    const [doubt] = deceasedDoubts(input(conan).deceased)
    expect(doubt).toMatchObject({
      code: 'deceased',
      detail: expect.stringContaining('Wakana Yamazaki'),
    })
    expect(deceasedDoubts([])).toEqual([])
    expect(
      newsDoubts({
        draft: {
          title: 'A',
          standfirst: 'B',
          body: [{ type: 'paragraph', text: 'C' }],
          composedBy: 'model',
          checkFlags: [],
        },
        type: 'announcement',
        language: 'en',
        hasSureMain: true,
        isAdult: false,
        main: { isConfirmed: true, why: '', terms: [] },
        reading: { status: 'read', findings: [] },
        deceased: ['Wakana Yamazaki'],
        isStillShown: true,
        hasFailed: false,
        isAutoOn: true,
        publishedToday: 0,
      }).map(({ code }) => code)
    ).toContain('deceased')
  })
})

describe('one role', () => {
  const cast = (...values: string[]) =>
    mergeFacts([
      signal({
        facts: {
          labelled: true,
          events: ['cast'],
          eventWork: 'Foo',
          cast: values,
        },
      }),
    ])

  it('with two people and no word of why is told by neither', () => {
    const facts = cast(
      'Ran Mori: Wakana Yamazaki',
      'Ran: Akemi Okamura',
      'Conan: Minami Takayama'
    )
    expect(facts.claims).toHaveLength(1)
    expect(facts.conflicts).toEqual([
      'The sources give two people for the role of Ran Mori, Wakana Yamazaki and Akemi Okamura, and do not say why',
    ])
  })

  it('keeps a voice per age, and one name written in two ways', () => {
    expect(
      cast('Ran: Emi Oka', 'Young Ran: Mia Sato', 'Theo: Yūma Ōno').claims
    ).toHaveLength(3)
    expect(cast('Ran: Yūma Ōno', 'Ran Mori: Yuuma Ono').conflicts).toEqual([])
  })
})

describe('the plain draft', () => {
  const LEAKS =
    /Known before|Also new|Context:|Announced by:|Announced for|Native title:|(?:cast|staff|studio): |\|/

  it('has only normal sentences', () => {
    const story = input({
      events: ['staff', 'premiere'],
      eventWork: 'Millennium Family',
      nativeTitle: '踊る千年家族',
      announcedBy: 'the official website',
      about: ['author|Sho Kasugai', 'channel|TBS', 'channel|BS11'],
      staff: ['Color Key Artist: Akiko Shibata'],
      studio: 'PartsCraft',
      songs: ['Sou|Dear You|opening'],
      streaming: ['HIDIVE|Worldwide'],
      dated: [
        'premiere|2027-spring|Millennium Family',
        'premiere|2027-04|Millennium Family',
      ],
      background: ['cast|Theo: Rikuya Yasuda', 'staff|Director: Masato Jinbo'],
    })
    const text = textOf(story)
    expect(text).not.toMatch(LEAKS)
    for (const told of [
      'The official website made the announcement.',
      'includes Akiko Shibata (Color Key Artist)',
      'Millennium Family premieres in April 2027.',
      'The already known cast includes Rikuya Yasuda as Theo.',
      'HIDIVE streams Millennium Family worldwide.',
      'Sou performs "Dear You", the opening theme song of Millennium Family.',
    ])
      expect(text).toContain(told)
    expect(text).not.toContain('spring')
  })

  it('names whoever is new in the text and few in the headline', () => {
    const story = input({
      events: ['cast'],
      eventWork: 'Foo',
      cast: ['Vera: Emi Oka', 'Rolf: Ken Abe', 'Mia: Rei Sato'],
    })
    expect(templateDraft(story)?.title).toBe(
      'Emi Oka and 2 more join the cast of Foo'
    )
    expect(textOf(story)).toContain(
      'Emi Oka as Vera, Ken Abe as Rolf and Rei Sato as Mia join the cast of Foo.'
    )
  })

  it('does not end a season with a volume of its manga', () => {
    const story = input({
      events: ['ending'],
      eventWork: 'Tokyo Revengers',
      eventSeason: '4',
      about: ['lastVolume|31', 'started|2017-03', 'publisher|Kodansha'],
    })
    expect(textOf(story)).toContain(
      'Season 4 of Tokyo Revengers comes to an end.'
    )
    expect(textOf(story)).not.toMatch(/volume|2017|Kodansha/)
  })
})

describe('facts of the work', () => {
  it('are those of the spin-off, not of the work it comes from', () => {
    const story = input({
      events: ['new-anime'],
      eventWork: 'Cosmic Princess Kaguya',
      eventRelation: 'spin-off',
      about: ['author|Teruya'],
    })
    expect(textOf(story)).toContain('A spin-off anime of Cosmic Princess')
    expect(textOf(story)).not.toContain('Teruya')
  })

  it('name one channel, and one person once', () => {
    const text = textOf(
      input({
        events: ['staff'],
        eventWork: 'Foo',
        about: ['channel|TBS'],
        staff: ['Color Key Artist: Rei Abe', 'Color Design: Rei Abe'],
      })
    )
    expect(text).toContain('The television channel of Foo is TBS.')
    expect(text).toContain('includes Rei Abe (Color Key Artist, Color Design).')
  })
})

describe('what was known', () => {
  const known = input({
    events: ['new-season'],
    eventWork: 'Foo',
    eventSeason: '2',
    background: [
      ...['A', 'B', 'C', 'D', 'E'].map((x) => `cast|Role ${x}: Actor ${x}`),
      'staff|Director: Rei Abe',
      'songs||Period|opening',
    ],
  })

  it('is three names in one sentence at most, for the model too', () => {
    const lines = known.input.facts.map(({ text }) => text)
    expect(lines.filter((line) => line.startsWith('Known before'))).toEqual([
      'Known before, not news: the cast includes Actor A as Role A, Actor B as Role B and Actor C as Role C.',
    ])
    expect(textOf(known)).not.toMatch(/Actor D|Rei Abe|Period/)
  })

  it('is flagged when a draft says that it joins', () => {
    const flags = meaningFlags(known, 'Mia Oka joins Foo.', 0)
    expect(flags).toContainEqual({ kind: 'phrase', text: 'joins', block: 0 })
  })

  it('leaves the dates of our catalog out of the headline', () => {
    const story = {
      ...known,
      catalogDates: [
        { role: 'premiere' as const, value: '2026-01-22', subject: 'Foo' },
      ],
    }
    const text = 'Foo aired on January 22, 2026.'
    expect(meaningFlags(story, text, 'standfirst')).toHaveLength(1)
    expect(meaningFlags(story, text, 0)).toEqual([])
  })
})

describe('the facts an editor sees', () => {
  it('have words, not our codes', () => {
    const rows = factRows([
      {
        sourceName: 'ANN',
        url: 'https://example.test/a',
        facts: {
          reader: 4,
          labelled: true,
          about: ['channel|TBS', 'started|2017-03'],
          nativeTitle: 'フー',
          deceased: ['Emi Oka'],
          background: ['cast|Vera: Mia Sato'],
          streaming: ['HIDIVE|'],
        },
      },
    ]).map(({ name, value }) => `${name}: ${value}`)
    expect(rows).toEqual([
      'Television channel: TBS',
      'Started: March 2017',
      'Native title: フー',
      'Has died: Emi Oka',
      'Already known: Cast: Mia Sato as Vera',
      'Streaming: HIDIVE',
    ])
  })
})
