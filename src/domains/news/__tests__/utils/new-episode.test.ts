/** A new episode announced is news of its own, told apart from the others. */
import { describe, expect, it } from 'vitest'
import { parseReading } from '@ai/agents/news-author/claim-line'
import { factsOfReading } from '@news/utils/source-claims'
import { buildStoryInput } from '@news/utils/story-input'
import { material, signal } from './story-material'

const HEAD =
  "Monogatari Off & Monster Season Anime Gets New 'Yoimonogatari' Episode"
const NEWS =
  'Aniplex announced on Thursday that the MONOGATARI Series: OFF & MONSTER Season anime will get another new episode titled "Yoimonogatari: Mayoi Snail." The company streamed a teaser trailer:'
const AIRED =
  'Wazamonogatari: Karen Ogre aired on Thursday, with Eri Kitamura starring as Karen Araragi.'
const page = {
  number: 1,
  outlet: 'ann',
  sourceName: 'Anime News Network',
  date: '2026-12-31',
  paragraphs: [HEAD, NEWS, AIRED],
}
const given = material({
  entries: [],
  signals: [
    signal({
      title: HEAD,
      facts: { labelled: true, titles: ['Yoimonogatari'] },
    }),
  ],
})

const line = (quote: string) =>
  `new|new-episode|Yoimonogatari: Mayoi Snail|about=Monogatari Off & Monster season|S1P2|"${quote}"`
const CUT = String.raw`Aniplex announced on Thursday ... will get another new episode titled \"Yoimonogatari: Mayoi Snail\"`
const CAST = `new|cast|Eri Kitamura|about=Monogatari Off & Monster season;role=Karen Araragi|S1P3|"with Eri Kitamura starring as Karen Araragi"`

const read = (...lines: string[]) =>
  factsOfReading(parseReading(lines), [page], buildStoryInput(given))

describe('a new episode', () => {
  it('is the event of its series, quoted with a cut', () => {
    const found = read(line(CUT))
    const built = buildStoryInput(given, found?.facts)

    expect(built.events[0]).toBe('new-episode')
    expect(built.work).toBe('Monogatari Off & Monster season')
    expect(built.eventName).toBe('Yoimonogatari: Mayoi Snail')
    expect(built.main.isFound).toBe(true)
    expect(found?.isMainRead).toBe(true)
  })

  it('takes no fact of another episode of the page', () => {
    const found = read(line(CUT), CAST)

    expect(found?.facts.events).toEqual(['new-episode'])
    expect(JSON.stringify(found?.facts.claims)).not.toContain('Kitamura')
  })
})
