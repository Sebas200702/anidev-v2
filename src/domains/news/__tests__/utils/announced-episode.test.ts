/** The one episode a page surely announces is its main claim by code. */
import { describe, expect, it } from 'vitest'
import { parseReading } from '@ai/agents/news-author/claim-line'
import {
  episodePage,
  HEAD,
  RUN_A,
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
const read = (lines: string[], ...pages: (typeof episodePage)[]) =>
  factsOfReading(
    parseReading(lines),
    pages.length ? pages : [episodePage],
    buildStoryInput(given)
  )
const LOST = 'the main claim is the new episode'
const STAFF =
  'new|staff|Akio Watanabe|role=character designer|S1P4|"Akio Watanabe was also back as character designer"'
const STREAM =
  'background|streaming|Crunchyroll|about=Monogatari Off & Monster Season|S1P6|"Crunchyroll streamed the anime as it was released in Japan"'
const OTHER =
  'new|theme_song|Shelter|artist=Mulasaki Ima|S1P5|"Mulasaki Ima performs the episode\'s theme song "Shelter.""'

const pageOf = (...paragraphs: string[]) => ({ ...episodePage, paragraphs })
const [head, news] = episodePage.paragraphs

describe('the episode of a page whose main claim was lost', () => {
  it.each([
    ['its line alone', [LOST, STAFF, STREAM]],
    ['every line', [LOST, 'cast: nobody']],
    ['no line at all', []],
    ['it, with only background', [STREAM]],
    ['it, for a quote the page has not', [RUN_A[0].replace('get', 'lose')]],
  ])('is the news when the answer lost %s', (_, lines) => {
    const found = read(lines)
    const built = buildStoryInput(given, found?.facts)
    const whole = buildStoryInput(given, read(RUN_A)?.facts)

    expect(found?.isMainRead).toBe(true)
    expect(built.events).toEqual(['new-episode'])
    expect(built.main).toEqual(whole.main)
    expect(built.eventName).toBe('Yoimonogatari: Mayoi Snail')
    expect(built.work).toBe('Monogatari Off & Monster Season')
  })

  it('is not when the model says another event', () => {
    const found = read([OTHER])
    expect(found?.facts.events).toEqual(['music'])
    expect(found?.facts.eventName).toBeNull()
  })

  it('is the claim of the model when it stands', () => {
    const found = read([
      RUN_A[0].replace('about=Monogatari', 'about=x;about=Monogatari'),
      STAFF,
    ])
    expect(found).toEqual(read([...RUN_A, STAFF]))
  })

  it.each([
    ['tells of several', pageOf(head.replace('Episode', 'Episodes'), news)],
    ['names no title', pageOf(head, news.replace(/titled.*Snail\."/, 'soon.'))],
    ['names no series', pageOf("New 'Yoimonogatari' Episode Announced", news)],
    [
      'only reports a rumor',
      pageOf(head, news.replace('Aniplex announced', 'It is rumored')),
    ],
  ])('is not when the page %s', (_, page) => {
    expect(read([LOST], page)).toBeNull()
  })

  it('is not when two pages announce different ones', () => {
    const other = pageOf(
      ...[head, news].map((text) => text.replaceAll('Yoimonogatari', 'Koyomi'))
    )
    expect(read([LOST], episodePage, { ...other, number: 2 })).toBeNull()
  })
})
