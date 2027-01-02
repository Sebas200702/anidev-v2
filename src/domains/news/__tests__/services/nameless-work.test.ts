/** Story 199 rewritten in production: its work became "Season 3 Cour 2". */
import './gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { parseReading } from '@ai/agents/news-author/claim-line'
import { courPages } from '@news/__tests__/fixtures/round-pages'
import { animeEntry, signal } from '@news/__tests__/utils/story-material'
import { composeStory } from '@news/services/composer'
import { factSummaries } from '@news/services/composer/summary'
import { factsOfReading } from '@news/utils/source-claims'
import {
  buildStoryInput,
  mergeFacts,
  type ReportedFacts,
} from '@news/utils/story-input'
import { newsSentence } from '@news/utils/story-input/news-sentence'
import { newsValues } from '@news/utils/story-input/main-claim'
import { env, reset } from './gate-fakes'
import { courStory, stored } from './round-stories'

const TITLE =
  'Mushoku Tensei: Jobless Reincarnation Season 3 Cour 2 set for July 2027 premiere'
const RIGHT = 'Cour 2 of season 3 of Mushoku Tensei premieres in July 2027.'
const labels = { labelled: true, language: 'en', reader: 5 }
const signals = [
  signal({
    title:
      "Mushoku Tensei: Jobless Reincarnation Season 3 Anime's Part 2 Airs in July 2027",
    facts: {
      ...labels,
      cast: [
        'Eris Boreas Greyrat: Ai Kakuma',
        'Nina Farion: Haruka Tomatsu',
        'Gal Farion: Tetsu Inada',
      ],
    },
  }),
  signal({
    sourceName: 'Anime Corner',
    title:
      'Mushoku Tensei Season 3 Cour 2 Reveals July 2027 Premiere and Orsted Teaser Visual',
    facts: {
      ...labels,
      dated: ['premiere|2027-07|Mushoku Tensei season 3'],
      events: ['premiere'],
      unknown: ['cast|Rudeus: Yumi Uchiyama'],
      eventPart: 'cour 2',
      eventWork: 'Mushoku Tensei',
      eventSeason: '3',
    },
  }),
]
const entry = animeEntry({
  id: 59193,
  isMain: true,
  data: { title: 'Mushoku Tensei III: Isekai Ittara Honki Dasu' },
})
const lineOf = (about: string) =>
  `new|premiere|2027-07|about=${about}|S2P2|"Season 3 Cour 2 will premiere in July 2027"`
const readWith = (about: string) =>
  factsOfReading(parseReading([lineOf(about)]), courPages, mergeFacts(signals))
    ?.facts

const factsWith = (over: Partial<ReportedFacts>): ReportedFacts => ({
  ...mergeFacts(signals),
  ...over,
})
const tell = (over: Partial<ReportedFacts>) => {
  const facts = factsWith(over)
  return newsSentence(facts, newsValues(facts))
}
const summariesWith = (over: Partial<ReportedFacts>) =>
  factSummaries(
    buildStoryInput(
      { type: 'date', signals, entries: [entry] },
      factsWith(over)
    ),
    'Something else',
    []
  )

describe('a reading whose about= is only a season and a part', () => {
  it.each(['Season 3 Cour 2', 'Season 3', 'the second cour', 'Cour 2'])(
    'takes its work from the labels: %s',
    (about) => {
      const facts = readWith(about)
      expect(facts?.work).toBe('Mushoku Tensei')
      expect(facts?.season).toBe('3')
      expect(JSON.stringify(facts?.claims)).not.toContain(`"${about}"`)
      const story = buildStoryInput(
        { type: 'date', signals, entries: [entry] },
        facts
      )
      expect(factSummaries(story, TITLE, [])).toEqual([RIGHT])
    }
  )

  it('gives the stored draft a whole sentence', async () => {
    reset()
    env.NEWS_AUTO_PUBLISH = 'false'
    courStory(false, 'Season 3 Cour 2')
    await composeStory(7)
    expect(stored().standfirst).toBe(RIGHT)
  })
})

describe('the sentence of a work', () => {
  beforeEach(reset)
  it.each([
    ['Foo Season 3', 'Cour 2 of Foo Season 3 premieres in July 2027.'],
    ['Foo Season 3 Part 2', 'Foo Season 3 Part 2 premieres in July 2027.'],
    [
      'Mob Psycho 100',
      'Cour 2 of season 3 of Mob Psycho 100 premieres in July 2027.',
    ],
    ['86', 'Cour 2 of season 3 of 86 premieres in July 2027.'],
    [
      'Part 5: Golden Wind',
      'Cour 2 of season 3 of Part 5: Golden Wind premieres in July 2027.',
    ],
  ])('says each season and part once: %s', (work, said) => {
    expect(tell({ work })).toBe(said)
    expect(summariesWith({ work, season: '3' })).toContain(said)
  })

  it.each(['Season 3 Cour 2', 'Foo Season 2', 'The Final Season'])(
    'is not used when garbled: %s',
    (work) => {
      expect(summariesWith({ work })).toEqual([])
    }
  )
})
