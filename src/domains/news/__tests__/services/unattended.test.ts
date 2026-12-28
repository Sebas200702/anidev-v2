/** Nobody reviews: a story publishes, is tried again later, or is given up. */
import './gate-mocks'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory } from '@news/services/composer'
import type { Doubt } from '@news/utils/news-doubts'
import { story } from './composer-support'
import {
  answers,
  authored,
  authorNewsArticle,
  changed,
  claim,
  director,
  edit,
  evidence,
  images,
  page,
  reading,
  readSourcePages,
  repo,
  reset,
  state,
  supported,
  sure,
} from './gate-fakes'
import { rejecting } from './reader-fake'

/** As the repository stores it: published, given up, or a draft. */
const store = (decide: (seen: object) => Doubt[], options: object) => {
  const { isFinal } = options as { isFinal?: (doubts: Doubt[]) => boolean }
  state.decided = decide(evidence)
  const isPublished = state.decided.length === 0
  const isDiscarded = !isPublished && !!isFinal?.(state.decided)
  return { id: 3, slug: 'a', isPublished, isDiscarded }
}
const later = (hours: number) =>
  vi.setSystemTime(Date.now() + hours * 3_600_000)
const DISCARDED = { status: 'stored', isPublished: false, isDiscarded: true }

beforeEach(() => {
  reset()
  vi.useFakeTimers({ toFake: ['Date'] })
  repo.insertDraft.mockImplementation(async (_, __, decide, options) =>
    store(decide, options)
  )
})
afterEach(() => vi.useRealTimers())

describe('a story of its own', () => {
  const EXTRA = 'Keiichiro Saito directed the earlier season.'
  const FIXED = 'Keiichiro Saito is the director of the show.'
  const write = (text: string) => {
    const [part] = supported.output.body
    const body = [{ ...part, text }]
    authorNewsArticle.mockResolvedValue(
      authored([claim, director], { ...supported.output, body })
    )
  }
  const calm = 'Keiichiro Saito is its director.'
  const text = () => JSON.stringify(repo.insertDraft.mock.calls[0][1].body)

  it('is repaired once by the editor, read again by both, and published', async () => {
    write(`${calm} ${EXTRA}`)
    reading.mockImplementation(rejecting(EXTRA, 1))
    edit.mockResolvedValue({
      ok: true,
      output: { sentences: [FIXED] },
      requests: 1,
      model: 'openai/gpt-oss-20b',
      usage: {},
    })
    expect(await composeStory(7)).toMatchObject({ isPublished: true })
    expect(edit).toHaveBeenCalledOnce()
    expect(text()).toContain(FIXED)
    expect(text()).not.toContain(EXTRA)
    // Two readings of all, then two of what is new.
    const asked = reading.mock.calls.map(([input]) => input.asked.length)
    expect(asked).toHaveLength(4)
    expect(asked.slice(2)).toEqual([1, 1])
  })

  it('goes without a sentence whose repair fails', async () => {
    const [{ text: told }] = supported.output.body
    write(`${calm} ${told} ${calm} ${EXTRA}`)
    reading.mockImplementation(rejecting(EXTRA, 2))
    expect(await composeStory(7)).toMatchObject({ isPublished: true })
    expect(edit).toHaveBeenCalledOnce()
    expect(text()).not.toContain(EXTRA)
  })
})

/** Its newest source says it since then. */
const told = (newsAtMs: number) =>
  repo.readStory.mockResolvedValue({ ...story(), links: [sure], newsAtMs })

describe('one that fails', () => {
  it('is tried once more by the next author, then given up', async () => {
    reading.mockImplementation(answers(1))
    expect(await composeStory(7)).toMatchObject({ reason: 'waiting' })
    expect(await composeStory(7)).toMatchObject({ reason: 'waiting' })
    expect(authorNewsArticle).toHaveBeenCalledOnce()
    later(1.1)
    expect(await composeStory(7)).toMatchObject(DISCARDED)
    expect(authorNewsArticle.mock.calls[1][2]).toMatchObject({
      exclude: ['openai/gpt-oss-120b'],
    })
    expect(changed).not.toHaveBeenCalled()
  })

  it.each([
    ['nobody could read it', () => reading.mockResolvedValue({ ok: false })],
    ['its pictures fail', () => images.mockRejectedValue(new Error('down'))],
    [
      'its pages do not open',
      () => readSourcePages.mockResolvedValue({ pages: [] }),
    ],
  ])('waits while it is news when %s, then is given up', async (_, arrange) => {
    arrange()
    told(Date.now())
    for (let round = 0; round < 14; round++) {
      expect(await composeStory(7)).toMatchObject({ reason: 'waiting' })
      expect(repo.insertDraft).not.toHaveBeenCalled()
      later(12.1)
    }
    expect(await composeStory(7)).toMatchObject(DISCARDED)
    expect(changed).not.toHaveBeenCalled()
  })
})

describe('what is given up before any model', () => {
  const with_ = (over: object) =>
    repo.readStory.mockResolvedValue({ ...story(), links: [sure], ...over })

  it.each([
    ['a death', { type: 'obituary' }],
    ['an interview', { type: 'interview' }],
    ['news of a week ago', { newsAtMs: Date.now() - 7 * 86_400_000 }],
  ])('%s', async (_, over) => {
    with_(over)
    expect(await composeStory(7)).toMatchObject(DISCARDED)
    for (const call of [readSourcePages, authorNewsArticle, reading]) {
      expect(call).not.toHaveBeenCalled()
    }
  })

  it.each([
    'Frieren Director Arrested for Assault',
    'Frieren Author Hospitalized After Stroke',
    'Frieren Voice Actor Dies at 60',
  ])('a headline like "%s"', async (title) => {
    const signals = story().signals.map((one) => ({ ...one, title }))
    with_({ signals })
    expect(await composeStory(7)).toMatchObject(DISCARDED)
    expect(authorNewsArticle).not.toHaveBeenCalled()
  })
})

it('publishes without an entry when the catalog has none', async () => {
  repo.readStory.mockResolvedValue({ ...story(), links: [] })
  images.mockResolvedValue([])
  repo.insertDraft.mockImplementation(async (_, __, decide, options) =>
    store((seen) => decide({ ...seen, hasSureMain: false }), options)
  )
  expect(await composeStory(7)).toMatchObject({ isPublished: true })
  expect(page.paragraphs).toHaveLength(2)
})
