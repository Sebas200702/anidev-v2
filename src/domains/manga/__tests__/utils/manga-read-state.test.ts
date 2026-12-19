/**
 * What the hero read button does for each chapter-list state.
 *
 * @module domains/manga/__tests__/utils/manga-read-state
 */
import { describe, expect, it, vi } from 'vitest'
import { awaitChapters, resolveReadState } from '@manga/utils/manga-read-state'

const chapters = [
  { id: 30, number: 3, pageCount: 9 },
  { id: 10, number: 1, pageCount: 9 },
]

describe('resolveReadState', () => {
  it('opens the lowest chapter when the list is known', () => {
    expect(
      resolveReadState({ malId: 7, chapters, pending: false })
    ).toMatchObject({
      kind: 'ready',
      chapterId: 10,
      href: '/manga/7/chapter/10',
      label: 'Start reading',
    })
  })

  it('continues from the saved chapter', () => {
    const state = resolveReadState({
      malId: 7,
      chapters,
      pending: false,
      progress: new Map([[30, 2]]),
    })
    expect(state).toMatchObject({ chapterId: 30, label: 'Continue ch. 3' })
  })

  it('is unknown while the list is pending, even with a partial list', () => {
    expect(resolveReadState({ malId: 7, chapters, pending: true }).kind).toBe(
      'unknown'
    )
    expect(
      resolveReadState({ malId: 7, chapters: [], pending: true }).kind
    ).toBe('unknown')
  })

  it('opens a catalog chapter while nothing has a source', () => {
    const catalog = [
      { id: 'n2', number: 2 },
      { id: 'n1', number: 1 },
      { id: 'n0.1', number: 0.1 },
    ]
    const base = { malId: 7, pending: true, catalog }
    expect(resolveReadState({ ...base, chapters: [] })).toMatchObject({
      kind: 'ready',
      chapterId: 'n1',
      href: '/manga/7/chapter/n1',
      label: 'Start reading',
    })
    expect(
      resolveReadState({ ...base, chapters, pending: false })
    ).toMatchObject({ chapterId: 10 })
  })

  it('is empty when nothing is coming', () => {
    expect(
      resolveReadState({ malId: 7, chapters: [], pending: false }).kind
    ).toBe('empty')
  })

  it('handles a single chapter numbered 0 and unnumbered chapters', () => {
    const zero = [{ id: 5, number: 0, pageCount: 1 }]
    expect(
      resolveReadState({ malId: 7, chapters: zero, pending: false })
    ).toMatchObject({ kind: 'ready', chapterId: 5, chapterNumber: 0 })
    const extra = [{ id: 8, number: Number.NaN, pageCount: 1 }]
    expect(
      resolveReadState({ malId: 7, chapters: extra, pending: false }).kind
    ).toBe('ready')
  })
})

describe('awaitChapters', () => {
  const sleep = vi.fn(async () => {})

  it('resolves once the list stops being pending', async () => {
    const load = vi
      .fn()
      .mockResolvedValueOnce({ chapters: [], pending: true })
      .mockResolvedValueOnce({ chapters, pending: false })
    const result = await awaitChapters({ load, sleep, now: () => 0 })
    expect(result).toEqual({ status: 'ready', chapters })
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('reports empty when the list settles without chapters', async () => {
    const load = vi.fn().mockResolvedValue({ chapters: [], pending: false })
    expect(await awaitChapters({ load, sleep, now: () => 0 })).toEqual({
      status: 'empty',
    })
  })

  it('errors when the request keeps failing until the deadline', async () => {
    const load = vi.fn().mockRejectedValue(new Error('down'))
    let clock = 0
    const result = await awaitChapters({
      load,
      sleep: async () => {
        clock += 5000
      },
      now: () => clock,
      timeoutMs: 15000,
    })
    expect(result).toEqual({ status: 'error' })
  })

  it('times out with an empty pending list as pending', async () => {
    let clock = 0
    const tick = async () => {
      clock += 5000
    }
    const none = vi.fn().mockResolvedValue({ chapters: [], pending: true })
    expect(
      await awaitChapters({ load: none, sleep: tick, now: () => clock })
    ).toEqual({ status: 'pending' })
  })

  it('reports pending when the deadline passes with a partial list', async () => {
    let clock = 0
    const tick = async () => {
      clock += 5000
    }
    const some = vi.fn().mockResolvedValue({ chapters, pending: true })
    expect(
      await awaitChapters({ load: some, sleep: tick, now: () => clock })
    ).toEqual({ status: 'pending' })
  })

  it('reports pending even when the partial list holds chapter 1', async () => {
    let clock = 0
    const some = vi
      .fn()
      .mockResolvedValue({ chapters: [{ id: 1, number: 1 }], pending: true })
    const result = await awaitChapters({
      load: some,
      sleep: async () => {
        clock += 5000
      },
      now: () => clock,
    })
    expect(result).toEqual({ status: 'pending' })
  })

  it('still resolves when the list completes right before the deadline', async () => {
    let clock = 0
    const load = vi
      .fn()
      .mockResolvedValueOnce({ chapters, pending: true })
      .mockResolvedValueOnce({ chapters, pending: true })
      .mockResolvedValueOnce({ chapters, pending: false })
    const result = await awaitChapters({
      load,
      sleep: async () => {
        clock += 5000
      },
      now: () => clock,
    })
    expect(result).toEqual({ status: 'ready', chapters })
  })
})
