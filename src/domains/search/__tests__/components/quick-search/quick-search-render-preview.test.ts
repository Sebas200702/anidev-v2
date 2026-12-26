// @vitest-environment happy-dom
/**
 * Unit tests for the quick-search preview panel painter.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-render-preview
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { QuickSearchParts } from '@search/components/quick-search/dom/elements'
import {
  cancelPreview,
  getCachedPreview,
  requestPreview,
} from '@search/components/quick-search/preview/fetch'
import type { AnimePreview } from '@search/utils/preview-facts'
import { renderPreview } from '@search/components/quick-search/preview/render'
import type { QuickSearchRow } from '@search/utils/search-rows'

vi.mock('@search/components/quick-search/preview/fetch', () => ({
  cancelPreview: vi.fn(),
  getCachedPreview: vi.fn(),
  requestPreview: vi.fn(),
}))

const row: QuickSearchRow = {
  id: 'anime-1',
  type: 'anime',
  title: 'Cowboy Bebop',
  subtitle: 'Bebop',
  meta: 'TV · 26 EP',
  thumb: 'poster',
  href: '/anime/1',
}

const preview: AnimePreview = {
  type: 'anime',
  imageUrl: '/media/anime/1/poster/large',
  synopsis: 'Space bounty hunters.',
  genres: ['Action'],
  titleJapanese: null,
  duration: '24 min per ep',
  airedFrom: '1998-04-03',
  airedTo: '1999-04-24',
  broadcastDay: null,
  source: 'Original',
  rating: null,
  scoredBy: 1000,
}

let parts: QuickSearchParts
let panel: HTMLElement
const matches = vi.fn(() => true)

beforeEach(() => {
  vi.clearAllMocks()
  delete document.documentElement.dataset.titleLang
  matches.mockReturnValue(true)
  vi.mocked(getCachedPreview).mockReturnValue(undefined)
  vi.stubGlobal('matchMedia', () => ({ matches: matches() }))
  document.body.innerHTML =
    '<aside hidden><div data-qsp-body></div><div data-qsp-actions></div></aside>'
  panel = document.querySelector('aside') as HTMLElement
  parts = { preview: panel } as unknown as QuickSearchParts
})

const body = () => panel.querySelector('[data-qsp-body]') as HTMLElement

describe('renderPreview', () => {
  it('does nothing without a panel', () => {
    renderPreview({ preview: null } as unknown as QuickSearchParts, row)
    expect(requestPreview).not.toHaveBeenCalled()
  })

  it('paints the row with a skeleton, then the loaded extras', () => {
    renderPreview(parts, row)
    expect(panel.hidden).toBe(false)
    expect(panel.dataset.ready).toBe('')
    expect(panel.dataset.type).toBe('anime')
    expect(body().textContent).toContain('Cowboy Bebop')
    expect(body().querySelector('[data-qsp-skeleton]')).not.toBeNull()
    expect(panel.querySelector('[data-qsp-actions] a')).not.toBeNull()
    const onSettle = vi.mocked(requestPreview).mock.calls[0][1]
    onSettle(preview)
    expect(body().querySelector('[data-qsp-skeleton]')).toBeNull()
    expect(body().textContent).toContain('Space bounty hunters.')
    expect(body().querySelector('dl')).not.toBeNull()
  })

  it('ignores a late payload once another row is active', () => {
    renderPreview(parts, row)
    const onSettle = vi.mocked(requestPreview).mock.calls[0][1]
    renderPreview(parts, { ...row, id: 'anime-2', title: 'Trigun' })
    onSettle(preview)
    expect(body().textContent).toContain('Trigun')
    expect(body().textContent).not.toContain('Space bounty')
  })

  it('drops the skeleton when the request fails', () => {
    renderPreview(parts, row)
    vi.mocked(requestPreview).mock.calls[0][1](undefined)
    expect(body().querySelector('[data-qsp-skeleton]')).toBeNull()
  })

  it('uses the cached payload without fetching', () => {
    vi.mocked(getCachedPreview).mockReturnValue(preview)
    renderPreview(parts, row)
    expect(requestPreview).not.toHaveBeenCalled()
    expect(cancelPreview).toHaveBeenCalled()
    expect(body().textContent).toContain('Space bounty hunters.')
  })

  it('skips the fetch on small viewports', () => {
    matches.mockReturnValue(false)
    renderPreview(parts, { ...row, subtitle: undefined, meta: '' })
    expect(requestPreview).not.toHaveBeenCalled()
    expect(cancelPreview).toHaveBeenCalled()
  })

  it('hides the panel when no row is active', () => {
    renderPreview(parts, row)
    renderPreview(parts, undefined)
    expect(panel.hidden).toBe(true)
    expect(panel.dataset.ready).toBeUndefined()
    expect(cancelPreview).toHaveBeenCalled()
  })

  it('tolerates a panel without body or actions', () => {
    panel.replaceChildren()
    renderPreview(parts, row)
    expect(panel.dataset.type).toBe('anime')
  })

  it('sets title language attributes and swaps preview title to active preference', () => {
    const localized: QuickSearchRow = {
      ...row,
      title: 'Sousou no Frieren',
      titleEnglish: "Frieren: Beyond Journey's End",
    }
    document.documentElement.dataset.titleLang = 'ja'
    vi.mocked(getCachedPreview).mockReturnValue({
      ...preview,
      titleJapanese: '葬送のフリーレン',
    })
    renderPreview(parts, localized)
    const titleEl = body().querySelector<HTMLElement>('[data-title-en]')
    expect(titleEl?.dataset.titleEn).toBe("Frieren: Beyond Journey's End")
    expect(titleEl?.dataset.titleJa).toBe('葬送のフリーレン')
    expect(titleEl?.textContent).toBe('葬送のフリーレン')
  })
})
