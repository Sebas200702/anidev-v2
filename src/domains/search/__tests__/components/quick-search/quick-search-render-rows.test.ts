// @vitest-environment happy-dom
/**
 * Unit tests for the quick-search row renderer.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-render-rows
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { QuickSearchParts } from '@search/components/quick-search/dom/elements'
import { renderPreview } from '@search/components/quick-search/preview/render'
import {
  renderGroups,
  setActiveRow,
} from '@search/components/quick-search/render/rows'
import type { QuickSearchRow } from '@search/utils/search-rows'

vi.mock('@search/components/quick-search/preview/render', () => ({
  renderPreview: vi.fn(),
}))

const anime: QuickSearchRow = {
  id: 'anime-1',
  type: 'anime',
  title: 'Cowboy Bebop',
  subtitle: 'カウボーイビバップ',
  meta: 'TV · 26 EP',
  status: 'Finished Airing',
  tag: 'MAIN',
  score: '8.75',
  note: '#1 RANKED',
  imageUrl: '/media/anime/1/poster',
  thumb: 'poster',
  href: '/anime/1',
}

const bare: QuickSearchRow = {
  id: 'staff-2',
  type: 'staff',
  title: 'Nobody',
  meta: '',
  thumb: 'round',
  href: '/search?q=Nobody',
}

const song: QuickSearchRow = {
  id: 'music-3',
  type: 'music',
  title: 'Tank!',
  badge: 'OP',
  meta: 'Cowboy Bebop',
  thumb: 'square',
  audioUrl: '/a.mp3',
  streams: [{ provider: 'spotify', url: 'https://s.test' }],
  href: '/music/3',
}

let parts: QuickSearchParts

beforeEach(() => {
  vi.mocked(renderPreview).mockClear()
  delete document.documentElement.dataset.titleLang
  document.body.innerHTML = '<input /><ul></ul>'
  parts = {
    input: document.querySelector('input'),
    results: document.querySelector('ul'),
  } as unknown as QuickSearchParts
  Element.prototype.scrollIntoView = vi.fn()
})

describe('renderGroups', () => {
  it('renders labels and options for every row variant', () => {
    renderGroups(parts, [
      { type: 'anime', label: 'Anime', total: 7, rows: [anime, bare] },
      { type: 'music', label: 'Music', rows: [song] },
    ])
    const labels = parts.results.querySelectorAll('[role="presentation"]')
    expect(labels).toHaveLength(2)
    expect(labels[0].textContent).toBe('Anime07')
    expect(labels[1].textContent).toBe('Music')
    const options = parts.results.querySelectorAll('[role="option"]')
    expect(options).toHaveLength(3)
    const [first, second, third] = options
    expect(first.id).toBe('qs-anime-1')
    expect(first.querySelector('a')?.getAttribute('href')).toBe('/anime/1')
    expect(first.textContent).toContain('8.75')
    expect(first.textContent).toContain('#1 RANKED')
    expect(first.textContent).toContain('MAIN')
    expect(first.querySelector('[data-status]')).not.toBeNull()
    expect(first.querySelector('img')).not.toBeNull()
    expect(second.textContent).toBe('Nobody')
    expect(second.querySelector('svg')).not.toBeNull()
    expect(third.textContent).toContain('OP')
    expect(third.querySelector('[data-qs-play]')).not.toBeNull()
    expect(third.querySelector('a[target="_blank"]')).not.toBeNull()
    expect(renderPreview).not.toHaveBeenCalled()
  })

  it('omits labels for ungrouped rows and the note without one', () => {
    renderGroups(parts, [
      { type: 'anime', label: '', rows: [{ ...anime, note: undefined }] },
    ])
    expect(parts.results.querySelector('[role="presentation"]')).toBeNull()
    expect(parts.results.textContent).not.toContain('RANKED')
  })

  it('shows the facts line for a lone chip or tag', () => {
    renderGroups(parts, [
      {
        type: 'staff',
        label: '',
        rows: [
          { ...bare, id: 'a', tag: 'VA' },
          { ...bare, id: 'b', status: 'Publishing' },
        ],
      },
    ])
    const [tagged, chipped] = parts.results.querySelectorAll('li')
    expect(tagged.textContent).toBe('NobodyVA')
    expect(chipped.querySelector('[data-status]')).not.toBeNull()
  })

  it('hides the preview when there are no groups', () => {
    renderGroups(parts, [])
    expect(parts.results.children).toHaveLength(0)
    expect(renderPreview).toHaveBeenCalledWith(parts, undefined)
  })

  it('sets title language attributes and swaps row titles to the active preference', () => {
    const localized: QuickSearchRow = {
      ...anime,
      title: 'Sousou no Frieren',
      titleEnglish: "Frieren: Beyond Journey's End",
      titleJapanese: '葬送のフリーレン',
    }
    document.documentElement.dataset.titleLang = 'en'
    renderGroups(parts, [{ type: 'anime', label: '', rows: [localized] }])
    const titleEl = parts.results.querySelector<HTMLElement>('[data-title-en]')
    expect(titleEl?.dataset.titleEn).toBe("Frieren: Beyond Journey's End")
    expect(titleEl?.dataset.titleJa).toBe('葬送のフリーレン')
    expect(titleEl?.textContent).toBe("Frieren: Beyond Journey's End")

    document.documentElement.dataset.titleLang = 'ja'
    renderGroups(parts, [{ type: 'anime', label: '', rows: [localized] }])
    expect(
      parts.results.querySelector<HTMLElement>('[data-title-ja]')?.textContent
    ).toBe('葬送のフリーレン')
  })
})

describe('setActiveRow', () => {
  it('selects the option, links the input and previews the row', () => {
    renderGroups(parts, [{ type: 'anime', label: '', rows: [anime, bare] }])
    setActiveRow(parts, 1)
    const options = parts.results.querySelectorAll('[role="option"]')
    expect(options[0].getAttribute('aria-selected')).toBe('false')
    expect(options[1].getAttribute('aria-selected')).toBe('true')
    expect(parts.input.getAttribute('aria-activedescendant')).toBe('qs-staff-2')
    expect(renderPreview).toHaveBeenCalledWith(parts, bare)
  })

  it('clears the active descendant when out of range', () => {
    renderGroups(parts, [{ type: 'anime', label: '', rows: [anime] }])
    setActiveRow(parts, 0)
    vi.mocked(renderPreview).mockClear()
    setActiveRow(parts, -1)
    expect(parts.input.hasAttribute('aria-activedescendant')).toBe(false)
    expect(renderPreview).not.toHaveBeenCalled()
  })
})
