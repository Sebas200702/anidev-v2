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

  it('puts the TV first while casting and drops the image filters', () => {
    const casting = buildEpisodeSettingsTree({
      number: 7,
      tickets: episodeBarFixture.tickets,
      prefsProps: { prefs: {} as never, onChange: vi.fn() },
      cast: { device: 'Living room', hasTvScreen: true },
    })
    const rows = casting.groups.flatMap(({ rows }) => rows)

    expect(rows.slice(0, 3).map(({ id }) => id)).toEqual([
      'cast',
      'tv-screen',
      'language',
    ])
    expect(rows[0]?.value).toBe('Living room')
    expect(rows.some(({ id }) => id === 'enhance')).toBe(false)
    expect(renderToStaticMarkup(casting.views.cast?.render())).toContain(
      'Stop casting'
    )
    const screen = renderToStaticMarkup(casting.views['tv-screen']?.render())
    expect(screen.match(/role="switch"/g)).toHaveLength(7)
    expect(screen).toContain('Clock')
    expect(screen).toContain('Episode thumbnail')
  })

  it('has no TV screen on a receiver that cannot draw it', () => {
    const casting = buildEpisodeSettingsTree({
      number: 7,
      tickets: episodeBarFixture.tickets,
      prefsProps: { prefs: {} as never, onChange: vi.fn() },
      cast: { device: undefined, hasTvScreen: false },
    })
    const rows = casting.groups.flatMap(({ rows }) => rows)

    expect(rows[0]?.value).toBe('your TV')
    expect(rows.some(({ id }) => id === 'tv-screen')).toBe(false)
  })

  it('offers audio and subtitles only, with the style link', () => {
    const html = renderToStaticMarkup(tree.views.language?.render())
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
