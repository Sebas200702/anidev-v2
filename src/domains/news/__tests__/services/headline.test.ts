/** A title names its work and is short, whoever of the models wrote it. */
import { describe, expect, it } from 'vitest'
import { headlineProblem } from '@news/services/composer/headline'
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
