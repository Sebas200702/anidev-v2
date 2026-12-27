/** Real drafts: an event told as a season, and a headline with nothing else. */
import { describe, expect, it } from 'vitest'
import { meaningFlags, tellsEventAsStart } from '@news/utils/news-meaning'
import { templateDraft } from '@news/utils/news-template'
import { buildStoryInput } from '@news/utils/story-input'
import { signal } from './story-material'

const input = (facts: object) =>
  buildStoryInput({
    type: 'announcement',
    entries: [],
    signals: [signal({ facts: { language: 'en', labelled: true, ...facts } })],
  })
const bodyOf = (facts: object) =>
  (templateDraft(input(facts))?.body ?? [])
    .map((block) => ('text' in block ? block.text : ''))
    .join('\n')

describe('the date of an event', () => {
  const saint = input({
    events: ['new-season'],
    eventWork: 'A Tale of the Secret Saint',
    eventSeason: '2',
    dated: ['event|2027-07|A Tale of the Secret Saint season 2'],
  })
  const flagged = (text: string) =>
    meaningFlags(saint, text, 0).filter(({ kind }) => kind === 'date')

  it.each([
    'The new season of the television series is scheduled for July 2027.',
    'The new season is scheduled for July 2027, with a special event.',
    'Season 2 premieres in July 2027 after an event.',
    'The release of the new season is set for July 2027.',
    'In July 2027 the new season starts with an event.',
  ])('is no date of the season: %s', (text) => {
    expect(flagged(text)).toHaveLength(1)
    expect(tellsEventAsStart(saint, flagged(text))).toBe(true)
  })

  it.each([
    'A special event for season 2 is scheduled for July 2027.',
    'The cast of the new season attends an event in July 2027.',
    'In July 2027, a cast event will be held.',
  ])('is told as the date of that event: %s', (text) => {
    expect(flagged(text)).toEqual([])
    expect(tellsEventAsStart(saint, [])).toBe(false)
  })

  it('reaches the writer as nothing but an event', () => {
    const texts = saint.input.facts.map(({ text }) => text).join('\n')
    expect(texts).toMatch(/event, not of a season or premiere.*July 2027/i)
  })
})

describe('a draft with nothing but its headline', () => {
  const video = {
    events: ['trailer'],
    eventWork: 'Mera×Death',
    unknown: [
      'cast|Mera Kagari: Kaito Ishikawa',
      'cast|Thirteen: Shion Wakayama',
      'cast|Mizuki Kagari: Hana Hishikawa',
      'cast|Renge: Misaki Kuno',
      'staff|Director: Kenta Kushitani',
      'dated|premiere|2027-01-05|Mera×Death',
    ],
  }

  it('tells what the page gives of the work, never as new or as known', () => {
    const body = bodyOf(video)
    expect(body).toContain('Mera×Death premieres on January 5, 2027.')
    expect(body).toContain(
      'The cast includes Kaito Ishikawa as Mera Kagari, Shion Wakayama as Thirteen and Hana Hishikawa as Mizuki Kagari.'
    )
    expect(body).not.toMatch(/already|joins?|Misaki/)
  })

  it('leaves out what may be of another work', () => {
    expect(bodyOf({ ...video, eventRelation: 'spin-off' })).not.toMatch(
      /cast|premieres/
    )
  })

  it('changes nothing where there is more to tell', () => {
    expect(bodyOf({ ...video, about: ['author|Rei Abe'] })).not.toMatch(
      /cast includes/
    )
  })
})
