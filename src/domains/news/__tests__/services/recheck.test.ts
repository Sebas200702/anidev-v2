/** A draft held by something that passes is judged again, not written again. */
import '@news/__tests__/services/gate-mocks'
import {
  dueDrafts,
  keepReading,
  prepareRecheck,
  row,
  settleDue,
  two,
} from '@news/__tests__/services/recheck-support'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  answers,
  changed,
  authorNewsArticle,
  env,
  reading,
  readSourcePages,
  repo,
  state,
  write,
} from '@news/__tests__/services/gate-fakes'
import { forget } from '@news/__tests__/services/page-reading-fake'
import { recheckDue } from '@news/services/composer'

beforeEach(prepareRecheck)

describe('recheckDue', () => {
  it('publishes what the second reader agrees with, without writing', async () => {
    expect(await recheckDue(5)).toEqual({ checked: 1, published: 1 })
    expect(reading).toHaveBeenCalledTimes(2)
    expect(write).not.toHaveBeenCalled()
    expect(authorNewsArticle).not.toHaveBeenCalled()
    expect(settleDue).toHaveBeenCalledWith(7, row, expect.anything(), {
      canPublish: true,
      shown: 'f',
      mark: { detail: 'f', kind: 'k' },
      checkFlags: [],
      dry: expect.any(Function),
      record: expect.objectContaining({ models: expect.anything() }),
    })
    expect(changed).toHaveBeenCalledWith({ id: 3, slug: 'a' })
  })

  it.each([undefined, 'false', 'TRUE'])(
    'publishes none when %s',
    async (on) => {
      env.NEWS_AUTO_PUBLISH = on
      expect(await recheckDue(5)).toEqual({ checked: 1, published: 0 })
      expect(state.decided).toEqual([{ code: 'auto-off' }, { code: 'checked' }])
      expect(settleDue.mock.calls[0][3]).toMatchObject({ canPublish: false })
    }
  )

  it('only marks the text of a person, and never publishes it', async () => {
    const writeCheck = vi.fn().mockResolvedValue(true)
    Object.assign(repo, { writeCheck })
    dueDrafts.mockResolvedValue([{ ...row, writer: 'person' }])

    expect(await recheckDue(5)).toEqual({ checked: 1, published: 0 })
    expect(settleDue).not.toHaveBeenCalled()
    expect(write).not.toHaveBeenCalled()
    expect(writeCheck).toHaveBeenCalledWith(
      expect.objectContaining({
        articleId: 3,
        version: 't1',
        doubts: [expect.objectContaining({ code: 'read-from' })],
      })
    )
  })

  it('keeps the draft with what a reader finds', async () => {
    reading.mockImplementation(answers(2))
    expect(await recheckDue(5)).toEqual({ checked: 1, published: 0 })
    expect(state.decided).toMatchObject([
      { code: 'reading', quote: 'The premiere is set for January 15, 2027.' },
    ])
    expect(changed).not.toHaveBeenCalled()
  })

  it('holds one with a sentence the reader left without an answer', async () => {
    const whole = answers()
    reading.mockImplementation(async (input) => {
      const result = await whole(input)
      const [, ...rest] = result.output.answers
      return { ...result, output: { answers: rest } }
    })
    expect(await recheckDue(5)).toEqual({ checked: 1, published: 0 })
    expect(state.decided).toContainEqual(
      expect.objectContaining({ code: 'unsupported', kind: 'unread' })
    )
    expect(changed).not.toHaveBeenCalled()
  })

  it('holds one whose pages give orders now', async () => {
    const found = await readSourcePages()
    readSourcePages.mockResolvedValue({ ...found, isSuspicious: true })
    expect(await recheckDue(5)).toMatchObject({ published: 0 })
    expect(state.decided).toContainEqual({ code: 'orders' })
  })

  it('publishes none whose facts changed since it was written', async () => {
    repo.readStory.mockResolvedValue({
      ...(await repo.readStory()),
      facts: 'n',
    })
    expect(await recheckDue(5)).toMatchObject({ checked: 1, published: 0 })
    expect(state.decided).toContainEqual({ code: 'sources-changed' })
  })

  it('leaves a draft no longer due under the lock', async () => {
    dueDrafts.mockResolvedValueOnce([row]).mockResolvedValue([])
    await recheckDue(5)
    expect(reading).not.toHaveBeenCalled()
  })

  it('publishes nothing a person saved meanwhile', async () => {
    settleDue.mockResolvedValue(null)
    expect(await recheckDue(5)).toEqual({ checked: 1, published: 0 })
    expect(changed).not.toHaveBeenCalled()
  })

  it('stops at the limit of the round', async () => {
    dueDrafts.mockImplementation(two)
    expect(await recheckDue(1)).toMatchObject({ checked: 1 })
  })

  it('never publishes against pages that changed', async () => {
    const { pages } = await readSourcePages()
    const correction = 'Correction: ... Keiichiro Saito has died.'
    const paragraphs = [...pages[0].paragraphs, correction]
    readSourcePages.mockResolvedValue({ pages: [{ ...pages[0], paragraphs }] })
    expect(await recheckDue(5)).toEqual({ checked: 1, published: 0 })
    expect(changed).not.toHaveBeenCalled()
    expect(state.decided).toContainEqual({ code: 'sources-changed' })
  })

  it.each([
    ['no reading is kept', async () => forget()],
    ['the kept one failed', () => keepReading(1)],
    ['the kept one waits for quota', () => keepReading(0, 1)],
  ])('publishes none when %s', async (_, arrange) => {
    await arrange()
    expect(await recheckDue(5)).toMatchObject({ published: 0 })
    expect(state.decided).toContainEqual({ code: 'sources-changed' })
  })

  it('gives the reader the catalog the writer had', async () => {
    await recheckDue(5)
    const [{ catalog }] = reading.mock.calls[0]
    expect(catalog).toContain(
      'Premise of Sousou no Frieren: An elf outlives her party. She sets out again.'
    )
    expect(catalog.join()).not.toContain('Atsumi')
  })
})
