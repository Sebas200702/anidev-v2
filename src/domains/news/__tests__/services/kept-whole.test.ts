/** A draft for a person keeps its sentences, marked; no cut is silent. */
import './gate-mocks'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory } from '@news/services/composer'
import { newLedger } from '@news/services/composer/ledger'
import { secondLook } from '@news/services/composer/second-look'
import { trimArticle } from '@news/services/composer/trim'
import { calm, compose, told, who } from '@news/__tests__/utils/gate-compose'
import { buildStoryInput } from '@news/utils/story-input'
import { material } from '@news/__tests__/utils/story-material'
import {
  authored,
  authorNewsArticle,
  claim,
  director,
  env,
  page,
  reading,
  readSourcePages,
  repo,
  reset,
  state,
  supported,
} from './gate-fakes'

import { denying, rejecting } from './reader-fake'
import { logger } from '@utils/logger-util'

beforeEach(reset)
const FALSE = 'Ken Abe composes the music.'
const paragraphs = [...page.paragraphs, 'Ken Abe worked on the sound.']
const body = `${who} ${told}. ${calm} ${FALSE}`

describe('a draft a person will review', () => {
  it('keeps a doubtful sentence, with one alert', async () => {
    env.NEWS_AUTO_PUBLISH = 'false'
    reading.mockImplementation(denying(FALSE))
    const { text } = await compose({ paragraphs, body })
    expect(text).toContain(FALSE)
    const own = state.decided.filter(({ quote }) => quote === FALSE)
    expect(own).toHaveLength(1)
    expect(own[0].code).toBe('reading')
    expect(reading).toHaveBeenCalledTimes(2)
  })

  it('does without it when it then publishes itself', async () => {
    reading.mockImplementation(rejecting(FALSE, 2))
    const { text, isPublished } = await compose({ paragraphs, body })
    expect(text).not.toContain(FALSE)
    expect(isPublished).toBe(true)
  })

  it('waits whole when the cut leaves less than its pages deserve', async () => {
    reading.mockImplementation(rejecting(FALSE, 1))
    const more = 'The town by the river keeps a clock that nobody winds. '
    const long = [...paragraphs, more.repeat(20)]
    const { text, isPublished } = await compose({ paragraphs: long, body })
    expect(isPublished).toBe(false)
    expect(text).toContain(FALSE)
  })
})

describe('a main claim no quote gives', () => {
  it('is a note when the headline stands on the page', async () => {
    env.NEWS_AUTO_PUBLISH = 'false'
    const wrong = { ...claim, value: '2027-02-20' }
    readSourcePages.mockResolvedValue({ pages: [page], isSuspicious: false })
    authorNewsArticle.mockResolvedValue(
      authored([wrong, director], supported.output)
    )
    await composeStory(7)
    expect(repo.insertDraft).toHaveBeenCalledOnce()
    expect(state.decided).toContainEqual({ code: 'unconfirmed', kind: 'found' })
  })
})

describe('the ledger', () => {
  it('keeps a sentence nobody proves false, marked', () => {
    const story = buildStoryInput(material())
    const source = 'My team and I cried when the show opened on every island.'
    const lines = [who, `${told}.`, who, `${told}.`, who, `${told}.`]
    const text = [...lines, source, 'It airs weekly.', who].join(' ')
    const { headline, standfirst } = supported.output
    const trimmed = trimArticle(
      story,
      {
        headline,
        standfirst,
        body: [{ subheading: null, text, places: ['S1P1'] }],
      },
      [source]
    )
    expect(trimmed?.cuts).toEqual([])
    expect(trimmed?.article.body[0].text).toContain(source)
    expect(trimmed?.flags).toContainEqual({
      kind: 'speech',
      text: source,
      block: null,
    })
  })

  it('still asks the reader about an article edited twice', () => {
    const edited = newLedger()
    const spent = { requests: 1, tokens: 10, changed: 1 }
    for (let at = 0; at < 3; at++) edited.note('editor', spent)
    expect(edited.decide('editor', { marked: 2 })).toBe(false)
    expect(edited.decide('checker', { open: 2 })).toBe(true)
    edited.note('author', { ...spent, requests: 7 })
    expect(edited.decide('checker', { open: 2 })).toBe(false)
  })

  it('leaves a note when no request is left for the reader', async () => {
    const ledger = newLedger()
    ledger.note('author', { requests: 10, tokens: 10, changed: 0 })
    const built = buildStoryInput(material())
    const { headline, standfirst } = supported.output
    const text = `${who} ${told}. ${FALSE}`
    const seen = await secondLook({
      read: { built, sources: { pages: [page], ledger } } as never,
      draft: {
        title: headline,
        standfirst,
        body: [{ type: 'paragraph', text }],
        checkFlags: [],
        composedBy: 'model',
      } as never,
      pruned: { faultsIn: () => [], holding: [], isHeld: false } as never,
      mayPublish: false,
    })
    expect(reading).not.toHaveBeenCalled()
    expect(seen.reading).toEqual({ status: 'failed' })
  })

  it('keeps what each step cut, and logs no text of it', () => {
    const ledger = newLedger()
    ledger.cut({ reason: 'date', text: 'It opens in May.' })
    ledger.cut()
    expect(ledger.cuts()).toEqual([
      { reason: 'date', text: 'It opens in May.' },
    ])
    ledger.log(7)
    const logged = JSON.stringify(vi.mocked(logger.info).mock.calls)
    expect(logged).toContain('date')
    expect(logged).not.toContain('May')
  })
})
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))
