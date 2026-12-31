/**
 * Music settings tree — what the gear offers on a song.
 * @module domains/player/components/SettingsAside/trees/music
 * @remarks This song: view, version, quality. Listening: sound, sleep timer. Audio mode: lyrics level.
 */
import { clientText } from '@shared/i18n/translate/client'
import { ShortcutsSection } from '@player/components/PrefsPanel/OtherSections'
import {
  IconBadgeHd,
  IconLanguage,
  IconTypography,
  IconMoon,
  IconMovie,
  IconVersions,
  IconVolume,
} from '@tabler/icons-react'
import type {
  SettingsRowSpec,
  SettingsTree,
} from '@player/components/SettingsAside/types'
import { row } from './labels'
import { LyricsStylePanel } from '@player/components/LyricsStage/LyricsStylePanel'
import { popSettingsView } from '@player/services/settings-aside'
import { LyricsView } from './LyricsView'
import type { MusicSettingsInput } from './music-types'
import {
  ModeView,
  SleepView,
  SoundView,
  VersionView,
  VideoQualityView,
} from './music-views'

export type { MusicSettingsInput } from './music-types'

const songRows = (input: MusicSettingsInput): SettingsRowSpec[] => {
  const mode = input.pendingMode ?? input.mode
  const rows = [
    row(
      'mode',
      IconMovie,
      clientText('View as'),
      mode === 'video' ? clientText('Video') : clientText('Audio')
    ),
  ]
  if (input.versions.length > 1)
    rows.push(
      row(
        'version',
        IconVersions,
        clientText('Version'),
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
        clientText('Lyrics'),
        on.map(({ label }) => label).join(' · ') || clientText('Original')
      ),
      row('lyrics-style', IconTypography, clientText('Lyrics style'), '')
    )
  }
  if (mode === 'video' && input.resolutions.length > 1)
    rows.push(
      row(
        'quality',
        IconBadgeHd,
        clientText('Video quality'),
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
      ? clientText('{seconds} s crossfade', {
          seconds: input.crossfadeSeconds,
        })
      : clientText('No crossfade')
  const sound = input.isNormalized
    ? clientText('{fade} · levelled', { fade })
    : fade
  return {
    crumb: clientText('Song'),
    groups: [
      { title: clientText('This song'), rows: songRows(input) },
      {
        title: clientText('Listening'),
        rows: [
          row('sound', IconVolume, clientText('Sound'), sound),
          row('sleep', IconMoon, clientText('Sleep timer'), input.sleepLabel, {
            isActive: input.sleep !== undefined,
          }),
        ],
      },
    ],
    views: {
      mode: {
        title: clientText('View as'),
        render: () => <ModeView input={input} />,
      },
      version: {
        title: clientText('Version'),
        render: () => <VersionView input={input} />,
      },
      quality: {
        title: clientText('Video quality'),
        render: () => <VideoQualityView input={input} />,
      },
      sound: {
        title: clientText('Sound'),
        render: () => <SoundView input={input} />,
      },
      lyrics: {
        title: clientText('Lyrics'),
        render: () =>
          input.lyrics ? <LyricsView lyrics={input.lyrics} /> : null,
      },
      'lyrics-style': {
        title: clientText('Lyrics style'),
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
        title: clientText('Sleep timer'),
        render: () => <SleepView input={input} />,
      },
      shortcuts: {
        title: clientText('Keyboard shortcuts'),
        render: () => <ShortcutsSection />,
      },
    },
  }
}
