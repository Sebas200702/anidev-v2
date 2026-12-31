/** Lines of the author no code could read: what they cost, and the count. */
import './gate-mocks'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parseReading } from '@ai/agents/news-author/claim-line'
import { episodePage } from '@ai/__tests__/fixtures/new-episode-page'
import { composeStory } from '@news/services/composer'
import { logger } from '@utils/logger-util'
import {
  authored,
  authorNewsArticle,
  readSourcePages,
  repo,
  reset,
  state,
} from './gate-fakes'

vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

const LOST = [
  'Secret words of the answer',
  'new|publish|Secret|about=Foo|S1P2|"Secret quote"',
  'new|cast|Secret|about=Foo|P|"Secret quote"',
]
const DROPPED = { fields: 1, kind: 1, place: 1 }
const NEWS =
  'Another episode of Monogatari Off & Monster Season, Yoimonogatari: Mayoi Snail, was announced by Aniplex on Thursday.'

const answer = (paragraphs: string[]) => {
  readSourcePages.mockResolvedValue({
    pages: [{ ...episodePage, paragraphs }],
    isSuspicious: false,
  })
  const given = authored([], {
    headline: 'Monogatari Off & Monster Season gets Yoimonogatari episode',
    standfirst: 'Aniplex announced the episode on Thursday.',
    body: [{ subheading: null, text: NEWS, factIds: [] }],
  })
  const output = { ...given.output, ...parseReading(LOST) }
  authorNewsArticle.mockResolvedValue({ ...given, output })
}
const logged = () =>
  vi
    .mocked(logger.info)
    .mock.calls.filter(([, message]) => message === 'News newsroom')

beforeEach(() => {
  reset()
  vi.mocked(logger.info).mockClear()
  state.entries = []
  state.facts = { labelled: true, language: 'en' }
})

describe('an answer whose claim lines are all lost', () => {
  it('ends a story nothing else tells, and says why without its text', async () => {
    answer(['Studio Shares News', 'The studio shared a message with its fans.'])

    expect(await composeStory(7)).toMatchObject({
      status: 'skipped',
      reason: 'too-few-facts',
      dropped: DROPPED,
    })
    expect(logged()).toHaveLength(1)
    expect(logged()[0][0]).toMatchObject({
      storyId: 7,
      steps: [{ step: 'author', dropped: DROPPED }],
    })
    expect(JSON.stringify(logged())).not.toContain('Secret')
  })

  it('ends no story whose page surely announces an episode', async () => {
    answer(episodePage.paragraphs)

    expect(await composeStory(7)).toMatchObject({ status: 'stored' })
    expect(JSON.stringify(repo.insertDraft.mock.calls[0]?.[1])).toContain(NEWS)
    expect(logged()[0][0]).toMatchObject({
      steps: expect.arrayContaining([
        expect.objectContaining({ step: 'author', dropped: DROPPED }),
      ]),
    })
  })
})
