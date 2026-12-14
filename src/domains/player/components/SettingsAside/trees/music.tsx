/**
 * Music settings tree — what the gear offers on a song.
 *
 * @module domains/player/components/SettingsAside/trees/music
 * @remarks This song: view as (audio / video), version and video quality
 * when there is more than one; Listening: sound (crossfade, levelling),
 * sleep timer and loop A–B; in audio mode, the lyrics level (languages,
 * word sync, offset). The lyrics toggle and the queue stay on the bar.
 */
import { ShortcutsSection } from '@player/components/PrefsPanel/OtherSections'
import {
  IconBadgeHd,
  IconLanguage,
  IconTypography,
  IconMoon,
  IconMovie,
  IconRepeat,
  IconVersions,
  IconVolume,
} from '@tabler/icons-react'
import type { SettingsRowSpec, SettingsTree } from '../types'
import { row } from './labels'
import { LyricsStylePanel } from '@player/components/LyricsStage/LyricsStylePanel'
import { popSettingsView } from '@player/services/settings-aside'
import { LyricsView } from './LyricsView'
import type { MusicSettingsInput } from './music-types'
import {
  LoopView,
  ModeView,
  SleepView,
  SoundView,
  VersionView,
  VideoQualityView,
} from './music-views'

export type { MusicSettingsInput } from './music-types'

const LOOP_VALUE = { off: 'Off', a: 'A marked', on: 'On' } as const

const songRows = (input: MusicSettingsInput): SettingsRowSpec[] => {
  const mode = input.pendingMode ?? input.mode
  const rows = [
    row('mode', IconMovie, 'View as', mode === 'video' ? 'Video' : 'Audio'),
  ]
  if (input.versions.length > 1)
    rows.push(
      row(
        'version',
        IconVersions,
        'Version',
        input.version === undefined ? '—' : `v${input.version}`
      )
    )
  if (mode === 'audio' && input.lyrics) {
    const { options, layers } = input.lyrics
    const on = options.filter(({ layer }) => layers.includes(layer))
    rows.push(
      row(
        'lyrics',
        IconLanguage,
        'Lyrics',
        on.map(({ label }) => label).join(' · ') || 'Original'
      ),
      row('lyrics-style', IconTypography, 'Lyrics style', '')
    )
  }
  if (mode === 'video' && input.resolutions.length > 1)
    rows.push(
      row(
        'quality',
        IconBadgeHd,
        'Video quality',
        input.resolution ?? input.resolutions[0] ?? ''
      )
    )
  return rows
}

export const buildMusicSettingsTree = (
  input: MusicSettingsInput
): SettingsTree => {
  const fade =
    input.crossfadeSeconds > 0
      ? `${input.crossfadeSeconds} s crossfade`
      : 'No crossfade'
  const sound = input.isNormalized ? `${fade} · levelled` : fade
  return {
    crumb: 'Song',
    groups: [
      { title: 'This song', rows: songRows(input) },
      {
        title: 'Listening',
        rows: [
          row('sound', IconVolume, 'Sound', sound),
          row('sleep', IconMoon, 'Sleep timer', input.sleepLabel, {
            isActive: input.sleep !== undefined,
          }),
          row('loop', IconRepeat, 'Loop A–B', LOOP_VALUE[input.loopStep], {
            isActive: input.loopStep !== 'off',
          }),
        ],
      },
    ],
    views: {
      mode: { title: 'View as', render: () => <ModeView input={input} /> },
      version: {
        title: 'Version',
        render: () => <VersionView input={input} />,
      },
      quality: {
        title: 'Video quality',
        render: () => <VideoQualityView input={input} />,
      },
      sound: { title: 'Sound', render: () => <SoundView input={input} /> },
      lyrics: {
        title: 'Lyrics',
        render: () =>
          input.lyrics ? <LyricsView lyrics={input.lyrics} /> : null,
      },
      'lyrics-style': {
        title: 'Lyrics style',
        render: () =>
          input.lyrics ? (
            <LyricsStylePanel
              style={input.lyrics.style}
              onChange={input.lyrics.onStyle}
              onReset={input.lyrics.onStyleReset}
              onClose={popSettingsView}
            />
          ) : null,
      },
      sleep: {
        title: 'Sleep timer',
        render: () => <SleepView input={input} />,
      },
      loop: { title: 'Loop A–B', render: () => <LoopView input={input} /> },
      shortcuts: {
        title: 'Keyboard shortcuts',
        render: () => <ShortcutsSection />,
      },
    },
  }
}
