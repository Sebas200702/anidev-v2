/** A draft held by something that passes is judged again, not written again. */
import '@news/__tests__/services/gate-mocks'
import {
  dueDrafts,
  keepReading,
  memory,
  prepareRecheck,
  row,
  settleDue,
  two,
} from '@news/__tests__/services/recheck-support'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  answers,
  changed,
  authorNewsArticle,
  env,
  reading,
  readSourcePages,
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
      mark: expect.objectContaining({ detail: 'f' }),
      isFinal: expect.any(Function),
    })
    expect(changed).toHaveBeenCalledWith({ id: 3, slug: 'a' })
  })

  it.each([undefined, 'false', 'TRUE'])('does nothing when %s', async (on) => {
    env.NEWS_AUTO_PUBLISH = on
    expect(await recheckDue(5)).toEqual({ checked: 0, published: 0 })
    expect(dueDrafts).not.toHaveBeenCalled()
  })

  it('gives up what a reader finds: nobody will review it', async () => {
    reading.mockImplementation(answers(2))
    expect(await recheckDue(5)).toEqual({ checked: 1, published: 0 })
    expect(state.decided).toMatchObject([
      { code: 'reading', quote: 'The premiere is set for January 15, 2027.' },
    ])
    const [, , , { isFinal }] = settleDue.mock.calls[0]
    expect(isFinal(state.decided)).toBe(true)
    expect(isFinal([{ code: 'no-reading' }])).toBe(false)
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

  it('asks no reading when the pages give orders now', async () => {
    const found = await readSourcePages()
    readSourcePages.mockResolvedValue({ ...found, isSuspicious: true })
    await recheckDue(5)
    expect(reading).not.toHaveBeenCalled()
    expect(state.decided).toEqual([{ code: 'orders' }])
  })

  it('leaves a draft whose facts changed', async () => {
    dueDrafts.mockResolvedValue([{ ...row, facts: 'old' }])
    await recheckDue(5)
    expect(reading).not.toHaveBeenCalled()
    expect(settleDue).not.toHaveBeenCalled()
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

  it('leaves a draft whose sources or links changed since stored', async () => {
    dueDrafts.mockResolvedValue([{ ...row, shown: 'before' }])
    expect(await recheckDue(5)).toEqual({ checked: 0, published: 0 })
    expect(reading).not.toHaveBeenCalled()
    expect(settleDue).not.toHaveBeenCalled()
    expect(memory.map.size).toBe(0)
  })

  it('never publishes against pages that changed', async () => {
    const { pages } = await readSourcePages()
    const correction = 'Correction: ... Keiichiro Saito has died.'
    const paragraphs = [...pages[0].paragraphs, correction]
    readSourcePages.mockResolvedValue({ pages: [{ ...pages[0], paragraphs }] })
    expect(await recheckDue(5)).toEqual({ checked: 1, published: 0 })
    expect(reading).not.toHaveBeenCalled()
    expect(changed).not.toHaveBeenCalled()
    expect(state.decided).toEqual([{ code: 'sources-changed' }])
  })

  it.each([
    ['no reading is kept', async () => forget()],
    ['the kept one failed', () => keepReading(1)],
    ['the kept one waits for quota', () => keepReading(0, 1)],
  ])('asks nothing when %s', async (_, arrange) => {
    await arrange()
    await recheckDue(5)
    expect(reading).not.toHaveBeenCalled()
    expect(state.decided).toEqual([{ code: 'sources-changed' }])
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
