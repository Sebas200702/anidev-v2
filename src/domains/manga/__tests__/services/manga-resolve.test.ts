/**
 * Unit tests for the on-demand chapter resolve trigger.
 *
 * @module domains/manga/__tests__/services/manga-resolve
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getFull: vi.fn(),
  requestMissing: vi.fn(),
}))
vi.mock('../../services/manga-full', () => ({
  mangaFullService: { getMangaFullByMalId: mocks.getFull },
}))
vi.mock('../../services/manga-refresh', () => ({
  mangaRefresher: { requestMissing: mocks.requestMissing },
}))

const { mangaResolveService } = await import('../../services/manga-resolve')

const full = {
  value: {
    title: 'Chainsaw Man',
    titles: [
      { title: 'Chainsaw Man', type: 'main' },
      { title: 'Chensō Man', type: 'synonym' },
    ],
  },
}
const filled = {
  chapters: [
    {
      id: 1,
      number: 1,
      language: 'en',
      title: null,
      pageCount: null,
      providers: [],
    },
  ],
  languages: [{ language: 'en', count: 1 }],
  pending: false,
}
const empty = { chapters: [], languages: [], pending: false }

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getFull.mockResolvedValue(full)
  mocks.requestMissing.mockResolvedValue(true)
})

describe('mangaResolveService.ensureChapters', () => {
  it('leaves a state that has the wanted language untouched', async () => {
    const state = await mangaResolveService.ensureChapters(5, filled, 'en')
    expect(state).toBe(filled)
    expect(mocks.requestMissing).not.toHaveBeenCalled()
  })

  it('starts a language resolve when the language has no chapters', async () => {
    const state = await mangaResolveService.ensureChapters(5, filled, 'es')
    expect(mocks.requestMissing).toHaveBeenCalledWith({
      malId: 5,
      title: 'Chainsaw Man',
      synonyms: ['Chensō Man'],
      language: 'es',
    })
    expect(state).toEqual({ ...filled, pending: true })
  })

  it('starts a full resolve when nothing is stored and no language asked', async () => {
    const state = await mangaResolveService.ensureChapters(5, empty)
    expect(mocks.requestMissing).toHaveBeenCalledWith(
      expect.objectContaining({ malId: 5, language: undefined })
    )
    expect(state.pending).toBe(true)
  })

  it('is not pending when the cooldown holds and nothing runs', async () => {
    mocks.requestMissing.mockResolvedValue(false)
    const state = await mangaResolveService.ensureChapters(5, empty, 'es')
    expect(state.pending).toBe(false)
  })

  it('keeps the stored pending flag even when the cooldown holds', async () => {
    mocks.requestMissing.mockResolvedValue(false)
    const state = await mangaResolveService.ensureChapters(
      5,
      { ...empty, pending: true },
      'es'
    )
    expect(state.pending).toBe(true)
  })

  it('returns the state as is when the manga cannot be loaded', async () => {
    mocks.getFull.mockRejectedValue(new Error('missing'))
    expect(await mangaResolveService.ensureChapters(5, empty, 'es')).toBe(empty)
    expect(mocks.requestMissing).not.toHaveBeenCalled()
  })
})

describe('mangaResolveService.refreshLanguage', () => {
  it('resolves the language of a chapter the reader could not serve', async () => {
    await mangaResolveService.refreshLanguage(5, 'pt-BR')
    expect(mocks.requestMissing).toHaveBeenCalledWith(
      expect.objectContaining({ malId: 5, language: 'pt-BR' })
    )
  })
})
