/**
 * The trailer settings tree: YouTube subtitles, speed and the quality
 * YouTube decides.
 *
 * @module domains/player/__tests__/components/trailer-settings-tree
 */
import { buildTrailerSettingsTree } from '@player/components/SettingsAside/trees/trailer'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@player/components/PrefsPanel/OtherSections', () => ({
  ShortcutsSection: () => null,
}))

const input = {
  rate: 1,
  rates: [0.5, 1, 1.5, 2],
  captions: {
    active: 'es',
    tracks: [
      { languageCode: 'es', label: 'Spanish', isAuto: false },
      { languageCode: 'en', label: 'English', isAuto: true },
    ],
  },
  qualityHeight: 1080,
  onSetRate: vi.fn(),
  onSetCaptions: vi.fn(),
}

describe('buildTrailerSettingsTree', () => {
  it('lists subtitles, speed and quality with their values', () => {
    const tree = buildTrailerSettingsTree(input)
    expect(tree.crumb).toBe('Trailer')
    expect(
      tree.groups
        .flatMap(({ rows }) => rows)
        .map(({ id, value }) => [id, value])
    ).toEqual([
      ['subtitles', 'Spanish'],
      ['rate', '1× · Normal'],
      ['quality', '1080p · YouTube decides'],
    ])
  })

  it('keeps subtitles visible and says why when the video has none', () => {
    const tree = buildTrailerSettingsTree({ ...input, captions: undefined })
    const html = renderToStaticMarkup(tree.views.subtitles?.render())
    expect(html).toContain('This video has no subtitles')
    expect(tree.groups[0]?.rows[0]?.value).toBe('None')
  })

  it('marks automatic tracks', () => {
    const html = renderToStaticMarkup(
      buildTrailerSettingsTree(input).views.subtitles?.render()
    )
    expect(html).toContain('Automatic')
  })
})
