/**
 * The episode's settings aside tree: root rows with their values, Advanced
 * always visible, and the audio / subtitles detail built from the matrix.
 *
 * @module domains/player/__tests__/components/episode-settings-tree
 */
import { buildEpisodeSettingsTree } from '@player/components/SettingsAside/trees/episode'
import { episodeBarFixture } from '@player/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@player/components/PrefsPanel/PlaybackSection', () => ({
  PlaybackSection: () => null,
}))
vi.mock('@player/components/PrefsPanel/OtherSections', () => ({
  ShortcutsSection: () => null,
  SubtitlesSection: () => null,
}))

const tree = buildEpisodeSettingsTree({
  number: 7,
  tickets: episodeBarFixture.tickets,
  prefsProps: { prefs: {} as never, onChange: vi.fn() },
})

describe('buildEpisodeSettingsTree', () => {
  it('lists this episode, preferences and advanced, with their values', () => {
    expect(tree.crumb).toBe('Episode · E07')
    expect(tree.groups.map(({ title }) => title)).toEqual([
      'This episode',
      'Preferences',
      'Advanced',
    ])
    const rows = tree.groups.flatMap(({ rows }) => rows)
    expect(rows.map(({ id }) => id)).toEqual([
      'language',
      'quality',
      'enhance',
      'rate',
      'playback',
      'server',
    ])
    expect(rows[0]?.value).toBe('Japonés · Español')
    expect(rows[1]?.value).toBe('720p')
    expect(rows[3]?.value).toBe('1× · Normal')
    expect(rows[5]?.isDashed).toBe(true)
  })

  it('offers audio and subtitles only, with the style link', () => {
    const html = renderToStaticMarkup(<>{tree.views.language?.render()}</>)
    expect(html).toContain('Audio')
    expect(html).toContain('Subtitles')
    expect(html).toContain('Subtitle style')
    expect(html).not.toContain('HARDSUB')
  })

  it('has the nested subtitle style and the shortcuts views', () => {
    expect(tree.views['subtitle-style']?.title).toBe('Subtitle style')
    expect(tree.views.shortcuts?.title).toBe('Keyboard shortcuts')
  })
})
