/** What a round spends on a story whose pages cannot be read, or need not. */
import './gate-mocks'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory } from '@news/services/composer'
import {
  authored,
  claim,
  env,
  page,
  authorNewsArticle,
  readSourcePages,
  repo,
  reset,
  state,
  write,
} from './gate-fakes'

beforeEach(reset)

describe('the models a round asks', () => {
  it('opens no page and asks nobody while a failed reading waits', async () => {
    authorNewsArticle.mockResolvedValue({ ok: false })
    for (let round = 0; round < 3; round++) {
      expect(await composeStory(7)).toMatchObject({ reason: 'waiting' })
    }
    expect(readSourcePages).toHaveBeenCalledTimes(1)
    expect(authorNewsArticle).toHaveBeenCalledTimes(1)
    expect(write).not.toHaveBeenCalled()
    expect(repo.insertDraft).not.toHaveBeenCalled()
  })

  it('asks once for a story it reads, and nobody else writes', async () => {
    env.NEWS_AUTO_PUBLISH = undefined
    expect(await composeStory(7)).toMatchObject({ composedBy: 'model' })
    expect(authorNewsArticle).toHaveBeenCalledTimes(1)
    expect(write).not.toHaveBeenCalled()
  })

  it('writes from the facts once the page tries are spent', async () => {
    env.NEWS_AUTO_PUBLISH = 'false'
    vi.useFakeTimers({ toFake: ['Date'] })
    authorNewsArticle.mockResolvedValue({ ok: false })
    for (const hours of [0, 2, 9]) {
      vi.setSystemTime(Date.now() + hours * 3_600_000)
      await composeStory(7)
    }
    vi.useRealTimers()
    expect(authorNewsArticle).toHaveBeenCalledTimes(3)
    expect(write).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['a long page', 2, 'model'],
    ['a short page', 0, 'template'],
  ])('calls %s of a one-sentence story by its length', async (_, more, by) => {
    state.facts = {
      labelled: true,
      events: ['premiere'],
      eventWork: 'Sousou no Frieren',
      dated: ['premiere|2027-01-15|Sousou no Frieren'],
    }
    const extra = Array.from({ length: more }, () => 'word '.repeat(60))
    readSourcePages.mockResolvedValue({
      pages: [{ ...page, paragraphs: [...page.paragraphs, ...extra] }],
    })
    authorNewsArticle.mockResolvedValue(authored([claim]))
    expect(await composeStory(7)).toMatchObject(
      by === 'model' ? { composedBy: by } : { status: 'stored' }
    )
    expect(write).not.toHaveBeenCalled()
  })
})
