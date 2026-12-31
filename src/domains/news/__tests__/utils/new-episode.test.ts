/** A new episode announced is news of its own, told apart from the others. */
import { describe, expect, it } from 'vitest'
import { parseReading } from '@ai/agents/news-author/claim-line'
import {
  episodePage,
  HEAD,
  RUN_A,
  RUN_B,
} from '@ai/__tests__/fixtures/new-episode-page'
import { factsOfReading } from '@news/utils/source-claims'
import { buildStoryInput } from '@news/utils/story-input'
import { material, signal } from './story-material'

const given = material({
  entries: [],
  signals: [
    signal({
      title: HEAD,
      facts: { labelled: true, titles: ['Yoimonogatari'] },
    }),
  ],
})

const CUT = [
  String.raw`new|new-episode|Yoimonogatari: Mayoi Snail|about=Monogatari Off & Monster Season|S1P2|"Aniplex announced on Thursday ... will get another new episode titled \"Yoimonogatari: Mayoi Snail\""`,
]
const CAST =
  'new|cast|Eri Kitamura|about=Monogatari Off & Monster Season;role=Karen Araragi|S1P3|"The special stars Eri Kitamura as Karen Araragi"'

const read = (lines: string[], page = episodePage) =>
  factsOfReading(parseReading(lines), [page], buildStoryInput(given))

describe('a new episode', () => {
  it.each([
    ['quoted with a cut', CUT],
    ['with an underscore in its kind', RUN_A],
    ['with its place and quote as extras', RUN_B],
  ])('is the event of its series: %s', (_, lines) => {
    const found = read(lines)
    const built = buildStoryInput(given, found?.facts)

    expect(built.events).toEqual(['new-episode'])
    expect(built.work).toBe('Monogatari Off & Monster Season')
    expect(built.eventName).toBe('Yoimonogatari: Mayoi Snail')
    expect(built.main.isFound).toBe(true)
    expect(found?.isMainRead).toBe(true)
  })

  it('takes no fact of another episode of the page', () => {
    const found = read([...RUN_B, CAST])

    expect(found?.facts.events).toEqual(['new-episode'])
    expect(found?.facts.claims).toEqual([])
  })

  it('is not named by the title of its series', () => {
    const lines = [
      'new|new-episode|Foo: Snail Days|about=Foo|S1P2|"Foo gets a special episode titled Foo: Snail Days"',
      'new|staff|Emi Oka|role=director|S1P3|"Emi Oka is the director of the first Foo special"',
    ]
    const found = read(lines, {
      ...episodePage,
      paragraphs: [
        'Foo Gets New Episode',
        'Foo gets a special episode titled Foo: Snail Days.',
        'Emi Oka is the director of the first Foo special.',
      ],
    })

    expect(found?.facts.events).toEqual(['new-episode'])
    expect(found?.facts.claims).toEqual([])
  })
})
