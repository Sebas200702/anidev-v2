/**
 * The music settings tree: this song (view as, version, video quality),
 * listening (sound, sleep timer, loop A–B), values on the rows.
 *
 * @module domains/player/__tests__/components/music-settings-tree
 */
import {
  buildMusicSettingsTree,
  type MusicSettingsInput,
} from '@player/components/SettingsAside/trees/music'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@player/components/PrefsPanel/OtherSections', () => ({
  ShortcutsSection: () => null,
}))

const input: MusicSettingsInput = {
  mode: 'video',
  hasVideo: true,
  versions: [1, 2],
  version: 2,
  resolutions: ['1080p', '720p'],
  resolution: '720p',
  crossfadeSeconds: 0,
  isNormalized: true,
  sleepLabel: 'Off',
  loopStep: 'off',
  onMode: vi.fn(),
  onVersion: vi.fn(),
  onResolution: vi.fn(),
  onCrossfade: vi.fn(),
  onToggleNormalize: vi.fn(),
  onSleep: vi.fn(),
  onCancelSleep: vi.fn(),
  onMarkLoop: vi.fn(),
  onClearLoop: vi.fn(),
}

const rowsOf = (tree: ReturnType<typeof buildMusicSettingsTree>) =>
  tree.groups.flatMap(({ rows }) => rows)

describe('buildMusicSettingsTree', () => {
  it('lists this song and listening, with their values', () => {
    const tree = buildMusicSettingsTree(input)
    expect(tree.crumb).toBe('Song')
    expect(tree.groups.map(({ title }) => title)).toEqual([
      'This song',
      'Listening',
    ])
    expect(rowsOf(tree).map(({ id, value }) => [id, value])).toEqual([
      ['mode', 'Video'],
      ['version', 'v2'],
      ['quality', '720p'],
      ['sound', 'No crossfade · levelled'],
      ['sleep', 'Off'],
      ['loop', 'Off'],
    ])
  })

  it('hides version and video quality when there is nothing to pick', () => {
    const tree = buildMusicSettingsTree({
      ...input,
      mode: 'audio',
      versions: [1],
    })
    expect(rowsOf(tree).map(({ id }) => id)).toEqual([
      'mode',
      'sound',
      'sleep',
      'loop',
    ])
  })

  it('keeps Video visible but disabled when the song has none', () => {
    const tree = buildMusicSettingsTree({
      ...input,
      mode: 'audio',
      hasVideo: false,
    })
    const html = renderToStaticMarkup(tree.views.mode?.render())
    expect(html).toContain('No video for this song')
    expect(html).toMatch(/aria-disabled="true"|disabled=""/)
  })
})
