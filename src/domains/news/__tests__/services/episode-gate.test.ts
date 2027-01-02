/** From the lines of a model and a page to the stored draft of an episode. */
import './gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { parseReading } from '@ai/agents/news-author/claim-line'
import {
  episodePage,
  RUN_A,
  RUN_B,
} from '@ai/__tests__/fixtures/new-episode-page'
import { composeStory } from '@news/services/composer'
import {
  authored,
  authorNewsArticle,
  edit,
  env,
  reading,
  readSourcePages,
  repo,
  reset,
  state,
} from './gate-fakes'
import { rejecting } from './reader-fake'

const NEWS =
  'Another episode of Monogatari Off & Monster Season, Yoimonogatari: Mayoi Snail, was announced by Aniplex on Thursday.'
const TEASER = 'A teaser trailer came with the announcement.'
const SERIES =
  'ABEMA has offered the anime in Japan since July 2024, and its 14th episode followed in October 2024.'
const FALSE = [
  'Franchise veteran Akiyuki Simbo will again serve as chief director for Yoimonogatari: Mayoi Snail.',
  "Midori Yoshizawa is credited as the episode's director.",
  'The special stars Eri Kitamura as the character Karen Araragi.',
]
const HEADLINE = 'Monogatari Off & Monster Season gets Yoimonogatari episode'

const answerWith = (lines: string[], text: string, headline = HEADLINE) => {
  const { claims } = parseReading(lines)
  authorNewsArticle.mockResolvedValue(
    authored(claims, {
      headline,
      standfirst: 'The special aired Thursday at 9:00 p.m.',
      body: [{ subheading: null, text, factIds: [] }],
    })
  )
}
const stored = () => JSON.stringify(repo.insertDraft.mock.calls[0]?.[1])

beforeEach(() => {
  reset()
  env.NEWS_AUTO_PUBLISH = 'false'
  state.entries = []
  state.facts = { labelled: true, titles: ['Yoimonogatari'], language: 'en' }
  readSourcePages.mockResolvedValue({
    pages: [episodePage],
    isSuspicious: false,
  })
})

describe('the stored draft of a new episode', () => {
  it.each([
    ['A', RUN_A],
    ['B', RUN_B],
  ])('gives it nothing of the other one: run %s', async (_, lines) => {
    answerWith(lines, [NEWS, TEASER, ...FALSE, SERIES].join(' '))

    expect(await composeStory(7)).toMatchObject({ status: 'stored' })
    expect(stored()).toContain(NEWS)
    expect(stored()).toContain(SERIES)
    expect(stored()).toContain(HEADLINE)
    expect(stored()).not.toMatch(/Simbo|Yoshizawa|Kitamura|9:00/)
    expect(state.decided).toContainEqual({
      code: 'cut',
      detail: expect.stringContaining(
        `“${FALSE[1]}” told of the new episode what the page tells of another`
      ),
    })
  })

  it('takes no headline of the other one', async () => {
    const text = [NEWS, TEASER, SERIES].join(' ')
    answerWith(RUN_A, text, 'Yoimonogatari episode stars Eri Kitamura')
    await composeStory(7)

    expect(stored()).toContain('Yoimonogatari: Mayoi Snail')
    expect(stored()).not.toContain('Kitamura')
  })

  it('takes no repair that brings it back', async () => {
    answerWith(RUN_A, [NEWS, TEASER, SERIES].join(' '))
    reading.mockImplementation(rejecting(TEASER, 1))
    edit.mockImplementation(async (asked: { sentence: string }[]) => ({
      ok: true,
      usage: {},
      output: {
        sentences: asked.map(({ sentence }) =>
          sentence === TEASER
            ? 'A teaser trailer came with the special of SHAFT.'
            : sentence
        ),
      },
    }))
    await composeStory(7)

    expect(edit).toHaveBeenCalled()
    expect(stored()).not.toContain('SHAFT')
    // The one a reader rejected goes, and the true one after it stays.
    expect(stored()).not.toContain(TEASER)
    expect(stored()).toContain(SERIES)
  })
})
