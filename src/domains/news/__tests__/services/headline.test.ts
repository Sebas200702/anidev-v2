/** A title names its work and is short, whoever of the models wrote it. */
import { describe, expect, it } from 'vitest'
import {
  addsHeadlineProblem,
  headlineProblem,
  withFittingTitle,
} from '@news/services/composer/headline'
import type { StoryInput } from '@news/utils/story-input'

const WORK = 'The Fragrant Flower Blooms With Dignity'
const story = {
  work: WORK,
  subject: 'Kaoru Hana wa Rin to Saku',
  entryTitles: ['Kaoru Hana wa Rin to Saku', 'The Fragrant Flower'],
  eventName: null,
  aliases: [],
} as unknown as StoryInput

const STORED =
  'Saka Mikami announced that the manga will end in 2027, and thanked readers with an illustration on December 31, but did not give a final chapter date'

describe('the title check', () => {
  it('refuses a long title that names no work', () => {
    const reasons = headlineProblem(story, STORED)?.reasons.join(' ')

    expect(reasons).toContain('at most 100 characters')
    expect(reasons).toContain(`name the work, "${WORK}"`)
  })

  it.each([
    `${WORK} manga ends in 2027`,
    'Kaoru Hana wa Rin to Saku ends in 2027',
    'The Fragrant Flower ends in 2027',
  ])('takes any name of the work: %s', (title) => {
    expect(headlineProblem(story, title)).toBeNull()
  })

  it('takes the name of the event', () => {
    const named = { ...story, eventName: 'Yoimonogatari' }

    expect(headlineProblem(named, 'Yoimonogatari gets an episode')).toBeNull()
  })
})

const death = {
  ...story,
  work: 'Chibi Maruko-chan',
  events: ['death'],
} as unknown as StoryInput

const modelDraft = (title: string) => ({
  title,
  standfirst: 'x',
  body: [],
  composedBy: 'model' as const,
  modelName: 'm',
  checkFlags: [],
})

describe('the title of a death', () => {
  it.each([
    ['its event', death],
    ['its type', { ...death, events: [], input: { storyType: 'obituary' } }],
  ])('is never asked to name the work, told by %s', (_, of) => {
    const title = 'Voice Actress Tarako Dies at 63'
    const draft = modelDraft(title)

    expect(headlineProblem(of as StoryInput, title)).toBeNull()
    expect(withFittingTitle(of as StoryInput, draft)).toBe(draft)
  })
})

describe('the short name of a work', () => {
  const of = (work: string) =>
    ({ ...story, work, subject: null, entryTitles: [] }) as StoryInput

  it.each([
    [
      'Re:ZERO -Starting Life in Another World-',
      'Re:Zero Season 4 Adds Yui Horie to Its Cast',
    ],
    ['Frieren: Beyond Journey End', 'Frieren gets a second season'],
    ['Sword Art Online -Alicization-', 'Sword Art Online returns in April'],
  ])('passes: %s', (work, title) => {
    expect(headlineProblem(of(work), title)).toBeNull()
  })

  it.each([
    ['Love: The Animation', 'Studio says it would love to make more'],
    ['Sword: Art of War', 'A new sword is forged for the event'],
  ])('is no common word: %s', (work, title) => {
    expect(headlineProblem(of(work), title)).not.toBeNull()
  })
})

describe('a rewrite of a title', () => {
  const long = `${WORK} ${'ends soon '.repeat(9)}`

  it('is refused only for a problem the title did not have', () => {
    expect(addsHeadlineProblem(story, long, long)).toBe(false)
    expect(addsHeadlineProblem(story, `${WORK} ends`, long)).toBe(true)
    expect(addsHeadlineProblem(story, long, 'It ends')).toBe(true)
  })
})
