/**
 * The manga settings tree: this chapter (language, enhancement), reading
 * (mode and direction, page display), values on the rows.
 *
 * @module domains/player/__tests__/components/manga-settings-tree
 */
import {
  buildMangaSettingsTree,
  type MangaSettingsInput,
} from '@player/components/SettingsAside/trees/manga'
import { enhanceTicketFixture } from '@player/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@player/components/PrefsPanel/OtherSections', () => ({
  ShortcutsSection: () => null,
}))
vi.mock('@player/components/PrefsPanel/ReaderSection', () => ({
  ReaderSection: () => null,
}))

const input: MangaSettingsInput = {
  chapterNumber: 118,
  language: 'es',
  languages: ['es', 'en'],
  mode: 'single',
  direction: 'rtl',
  fit: 'width',
  zoom: 1.5,
  reader: {} as MangaSettingsInput['reader'],
  enhance: enhanceTicketFixture,
  onLanguage: vi.fn(),
  onMode: vi.fn(),
  onDirection: vi.fn(),
  onResetZoom: vi.fn(),
  onTapZones: vi.fn(),
}

describe('buildMangaSettingsTree', () => {
  it('lists this chapter and reading, with their values', () => {
    const tree = buildMangaSettingsTree(input)
    expect(tree.crumb).toBe('Chapter · 118')
    expect(
      tree.groups
        .flatMap(({ rows }) => rows)
        .map(({ id, value }) => [id, value])
    ).toEqual([
      ['language', 'Español'],
      ['enhance', enhanceTicketFixture.value],
      ['reading', 'Single page · Right to left'],
      ['display', 'Fit width · 150%'],
    ])
  })

  it('keeps vertical direction visible but disabled for paged modes', () => {
    const html = renderToStaticMarkup(
      buildMangaSettingsTree(input).views.reading?.render()
    )
    expect(html).toContain('Continuous only')
    expect(html).toContain('Tap zones')
  })

  it('says why the language is locked with a single one', () => {
    const tree = buildMangaSettingsTree({ ...input, languages: ['es'] })
    const html = renderToStaticMarkup(tree.views.language?.render())
    expect(html).toContain('Only language of this chapter')
  })

  it('hides the server row when fewer than two providers exist', () => {
    const tree = buildMangaSettingsTree({
      ...input,
      provider: 'mangadex',
      providers: ['mangadex'],
    })
    const ids = tree.groups.flatMap(({ rows }) => rows.map(({ id }) => id))
    expect(ids).not.toContain('server')
    expect(tree.views.server).toBeUndefined()
  })

  it('shows opaque server options when two or more providers exist', () => {
    const tree = buildMangaSettingsTree({
      ...input,
      provider: 'olympus',
      providers: ['manhwaweb', 'olympus'],
      onProvider: vi.fn(),
    })
    const rows = tree.groups.flatMap(({ rows: groupRows }) => groupRows)
    const serverRow = rows.find(({ id }) => id === 'server')
    expect(serverRow?.value).toBe('Server 2')
    const html = renderToStaticMarkup(tree.views.server?.render())
    expect(html).toContain('Server 1')
    expect(html).toContain('Server 2')
    expect(html).not.toContain('manhwaweb')
    expect(html).not.toContain('olympus')
  })
})
