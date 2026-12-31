/** A headline code did not understand is read on its page all the same. */
import './gate-mocks'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory } from '@news/services/composer'
import {
  authored,
  authorNewsArticle,
  claim,
  director,
  readSourcePages,
  repo,
  reset,
  state,
  supported,
  page,
} from './gate-fakes'

const HOUR_MS = 3_600_000

beforeEach(() => {
  reset()
  vi.useFakeTimers({ toFake: ['Date'] })
  state.entries = []
  state.facts = {
    reader: 5,
    titles: ['Yoimonogatari'],
    unknown: [
      'cast|Karen Araragi: Eri Kitamura',
      'trailerUrl|https://www.youtube.com/watch?v=HKoHrjF4JBg',
    ],
    labelled: true,
    language: 'en',
    candidates: ['anime:57864', 'manga:108177'],
  }
})
afterEach(() => vi.useRealTimers())

const told = 'Yoimonogatari premieres on January 15, 2027'
const answer = (about?: string) => {
  const extras = about ? { about } : {}
  const quote = 'will premiere on January 15, 2027'
  return authored(
    [
      { ...claim, extras, quote },
      { ...director, value: 'Akiyuki Shinbo', quote: 'Akiyuki Shinbo' },
    ],
    {
      headline: told,
      standfirst: `${told}.`,
      body: [{ ...supported.output.body[0], text: `${told}.` }],
    }
  )
}
const paragraphs = [
  "Monogatari Gets New 'Yoimonogatari' Episode",
  'Yoimonogatari will premiere on January 15, 2027. Its director is Akiyuki Shinbo.',
]
const unfetched = () =>
  readSourcePages.mockResolvedValue({ pages: [], isSuspicious: false })
const later = (hours: number) => vi.setSystemTime(Date.now() + hours * HOUR_MS)

describe('a story whose labels hold no main claim', () => {
  it('takes its claim and article from the page', async () => {
    readSourcePages.mockResolvedValue({ pages: [{ ...page, paragraphs }] })
    authorNewsArticle.mockResolvedValue(answer('Yoimonogatari'))

    expect(await composeStory(7)).toMatchObject({
      status: 'stored',
      composedBy: 'model',
    })
    expect(repo.insertDraft.mock.calls[0][1].title).toBe(told)
  })

  it('stays out when the reading names no work either', async () => {
    readSourcePages.mockResolvedValue({ pages: [{ ...page, paragraphs }] })
    authorNewsArticle.mockResolvedValue(answer())

    expect(await composeStory(7)).toMatchObject({ reason: 'too-few-facts' })
    expect(repo.insertDraft).not.toHaveBeenCalled()
  })

  it('waits for a page it could not fetch, three times at most', async () => {
    unfetched()

    expect(await composeStory(7)).toMatchObject({ reason: 'waiting' })
    expect(await composeStory(7)).toMatchObject({ reason: 'waiting' })
    expect(readSourcePages).toHaveBeenCalledTimes(1)
    later(2)
    expect(await composeStory(7)).toMatchObject({ reason: 'waiting' })
    later(7)
    expect(await composeStory(7)).toMatchObject({ reason: 'too-few-facts' })
    expect(readSourcePages).toHaveBeenCalledTimes(3)
    expect(authorNewsArticle).not.toHaveBeenCalled()
  })

  it('waits for a model that failed', async () => {
    readSourcePages.mockResolvedValue({ pages: [{ ...page, paragraphs }] })
    authorNewsArticle.mockResolvedValue({
      ok: false,
      error: { reason: 'exhausted' },
    })

    expect(await composeStory(7)).toMatchObject({ reason: 'waiting' })
    expect(repo.insertDraft).not.toHaveBeenCalled()
  })
})
