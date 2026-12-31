/** Nothing ends a written article but a person, whatever the switch says. */
import './gate-mocks'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { calm, compose, told, who } from '@news/__tests__/utils/gate-compose'
import { composeStory } from '@news/services/composer'
import type { Doubt } from '@news/utils/news-doubts'
import { draftRow, story } from './composer-support'
import {
  changed,
  env,
  evidence,
  page,
  reading,
  repo,
  reset,
  state,
  sure,
} from './gate-fakes'
import { denying } from './reader-fake'

const DAY = 86_400_000
const WAITING = { status: 'stored', isPublished: false }
const SPENT = { ok: false, error: { reason: 'exhausted' } }
const FALSE = 'Ken Abe composes the music.'
const paragraphs = [...page.paragraphs, 'Ken Abe worked on the sound.']
const body = `${who} ${told}. ${calm} ${FALSE}`

/** As the repository stores it: published, or a draft. */
const store = (decide: (seen: object) => Doubt[], canPublish: boolean) => {
  state.decided = decide(evidence)
  const isPublished = canPublish && state.decided.length === 0
  return { id: 3, slug: 'a', isPublished }
}
const with_ = (over: object, article: object | null = null) =>
  repo.readStory.mockResolvedValue({
    ...story(article),
    links: [sure],
    ...over,
  })
const codes = () => state.decided.map(({ code }) => code)
const options = () => repo.insertDraft.mock.calls[0][3]

describe.each(['false', 'true'])('with the switch at %s', (value) => {
  beforeEach(() => {
    reset()
    env.NEWS_AUTO_PUBLISH = value
    repo.insertDraft.mockImplementation(async (_, __, decide, given) =>
      store(decide, given.canPublish)
    )
    Object.assign(repo, { markFacts: vi.fn() })
  })

  it.each([
    ['its type', { type: 'obituary' }],
    [
      'a headline',
      {
        signals: [{ ...story().signals[0], title: 'Frieren Actor Dies at 60' }],
      },
    ],
  ])('keeps the story of a death in the queue, told by %s', async (_, over) => {
    with_(over)
    expect(await composeStory(7)).toMatchObject(WAITING)
    expect(state.decided).toContainEqual(
      expect.objectContaining({ code: 'type', kind: 'death' })
    )
    expect(options()).not.toHaveProperty('isFinal')
    // Whatever two readers said, a person decides: none is paid.
    expect(reading).not.toHaveBeenCalled()
    expect(codes()).toContain('no-reading')
  })

  it('stores at once a news of 8 days ago', async () => {
    with_({ newsAtMs: Date.now() - 8 * DAY })
    expect(await composeStory(7)).toMatchObject({ status: 'stored' })
    expect(options()).not.toHaveProperty('isFinal')
  })

  it('stores the text nobody could read, and says so', async () => {
    with_({})
    reading.mockResolvedValue(SPENT)
    expect(await composeStory(7)).toMatchObject(WAITING)
    expect(codes()).toContain('no-reading')
    expect(repo.insertDraft.mock.calls[0][1].composedBy).toBe('model')
  })

  it('stores one that failed, marked and whole', async () => {
    reading.mockImplementation(denying(`${told}.`))
    expect(await composeStory(7)).toMatchObject(WAITING)
    expect(state.decided).toContainEqual(
      expect.objectContaining({ code: 'reading', quote: `${told}.` })
    )
    expect(changed).not.toHaveBeenCalled()
  })

  it.each([
    ['a person edited', { isTouched: true }],
    ['a person wrote', { composedBy: 'person' }],
    ['the machine left', {}],
    ['had too few facts', { isPlaceholder: true, composedBy: 'template' }],
    ['is published', { status: 'published' }],
    ['a person discarded', { status: 'discarded' }],
  ])('writes over no draft that %s', async (_, over) => {
    const mark = { detail: 'old', kind: 'old' }
    with_({ facts: 'new' }, draftRow({ mark, ...over }))
    expect(await composeStory(7)).toMatchObject({ reason: 'exists' })
    expect(repo.replaceDraft).not.toHaveBeenCalled()
    expect(reading).not.toHaveBeenCalled()
  })
})

describe('while the user decides', () => {
  beforeEach(() => {
    reset()
    env.NEWS_AUTO_PUBLISH = 'false'
  })

  it('leaves a failed sentence in the text, marked', async () => {
    reading.mockImplementation(denying(FALSE))
    const { text, isPublished } = await compose({ paragraphs, body })
    expect(isPublished).toBe(false)
    expect(text).toContain(FALSE)
    expect(state.decided.filter(({ quote }) => quote === FALSE)).toHaveLength(1)
  })

  it('says when both readers agree', async () => {
    await composeStory(7)
    expect(reading).toHaveBeenCalledTimes(2)
    expect(codes()).toEqual(['auto-off', 'checked'])
    expect(repo.insertDraft.mock.calls[0][3].canPublish).toBe(false)
  })
})

describe('once the switch is on', () => {
  beforeEach(reset)
  const grave = 'Keiichiro Saito was detained by police.'

  it('goes without a grave sentence of another matter', async () => {
    const { isPublished, text } = await compose({
      paragraphs,
      body: `${who} ${told}. ${calm} ${calm} ${grave}`,
    })
    expect(text).not.toContain('police')
    expect(isPublished).toBe(true)
  })

  it('waits when its own headline tells it', async () => {
    const { isPublished, text } = await compose({
      paragraphs,
      headline: 'Keiichiro Saito detained by police',
      body: `${who} ${told}. ${calm} ${grave}`,
    })
    expect(isPublished).toBe(false)
    expect(text).toContain(grave)
    expect(state.decided).toContainEqual(
      expect.objectContaining({ code: 'type', kind: 'crime' })
    )
  })
})
