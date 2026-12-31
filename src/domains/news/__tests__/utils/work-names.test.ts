/** One way to know a work by its name, for a page, a title and a paragraph. */
import { describe, expect, it } from 'vitest'
import { episodePage } from '@ai/__tests__/fixtures/new-episode-page'
import { namesWork } from '@news/services/composer/headline-names'
import { namelessIn } from '@news/services/composer/nameless'
import { isOfWork } from '@news/utils/source-claims/page-work'
import { holdsWork } from '@news/utils/source-claims/work-names'
import type { StoryInput } from '@news/utils/story-input'

const WORK = 'Monogatari Off & Monster Season'

describe('holdsWork', () => {
  it.each([
    ['The MONOGATARI Series: OFF & MONSTER Season anime returns.', WORK],
    ['The Monogatari Off & Monster Season anime returns.', WORK],
    [`${WORK} returns.`, 'MONOGATARI Series: Off & Monster Season'],
    ['Foo Season 2 returns.', 'Foo Season 2'],
  ])('knows in "%s" the work %s', (text, name) => {
    expect(holdsWork(text, name)).toBe(true)
  })

  it.each([
    ['Monogatari Series: Monster Season returns.', WORK],
    ['Monogatari Series: Second Season returns.', WORK],
    ['Monogatari Series Off & Monster Season returns.', WORK],
    ['Monogatari Anime: Off & Monster Season returns.', WORK],
    ['The series: Off & Monster Season returns.', WORK],
    ['Foo Season 2 returns.', 'Foo Season 3'],
    ['Foo Series: Season 2 returns.', 'Foo Season 3'],
    ['Foo Series: Part 2 returns.', 'Foo Season 2'],
    ['Foo returns.', ''],
  ])('does not take "%s" for %s', (text, name) => {
    expect(holdsWork(text, name)).toBe(false)
  })
})

describe('whoever compares names', () => {
  const story = { work: WORK, aliases: [] } as unknown as StoryInput
  const claim = { source: 1, paragraph: 2 } as never
  const [, news] = episodePage.paragraphs
  const told = (text: string) =>
    isOfWork(claim, [{ ...episodePage, paragraphs: ['News', text] }], story)

  it('knows the work of the page', () => {
    expect(namelessIn(story, news)).toBeNull()
    expect(namesWork(story, news)).toBe(true)
    expect(told(news)).toBe(true)
  })

  it('takes no other part for it', () => {
    const other = 'Monogatari Series: Monster Season gets an episode.'
    expect(namelessIn(story, other)).not.toBeNull()
    expect(namesWork(story, other)).toBe(false)
    expect(told(other)).toBe(false)
  })
})
