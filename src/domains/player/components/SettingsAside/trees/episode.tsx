/**
 * Episode settings tree — what the gear offers on an episode.
 *
 * @module domains/player/components/SettingsAside/trees/episode
 * @remarks Mockup SettingsPanel, kind `episode`: This episode (audio and
 * subtitles, quality, enhance, speed), Preferences (playback) and Advanced
 * (video server, always visible). The audio / subtitles view only offers the
 * two language choices (`buildLanguageChoices`, no mode tabs);
 * subtitles are bound to the source, a dub disables them and says why.
 */
import type { EpisodeTicketsProps } from '@player/components/EpisodeDockBar/settings-models'
import type { PrefsViewProps } from '@player/components/SettingsAside/views/PlaybackView'
import { buildLanguageChoices } from '@player/engines/episode/matrix'
import {
  IconAdjustments,
  IconBadgeHd,
  IconGauge,
  IconLanguage,
  IconServer,
  IconSparkles,
} from '@tabler/icons-react'
import type { SettingsTree } from '@player/components/SettingsAside/types'
import { buildEpisodeViews } from './episode-view-map'
import { qualityValue, rateValue, row } from './labels'

export interface EpisodeSettingsInput {
  number: number
  tickets: EpisodeTicketsProps
  prefsProps: PrefsViewProps
}

const checkedLabel = (entries: { label: string; isChecked: boolean }[]) =>
  entries.find(({ isChecked }) => isChecked)?.label

export const buildEpisodeSettingsTree = ({
  number,
  tickets,
  prefsProps,
}: EpisodeSettingsInput): SettingsTree => {
  const { language, quality, rate, enhance } = tickets
  const matrix = buildLanguageChoices({
    languages: language.languages,
    selectedKey: language.selectedKey,
    offKeys: language.offKeys,
    isSubtitleOff: language.isSubtitleOff ?? false,
    originalLabel: language.originalLabel ?? 'Japanese',
  })
  const audio = checkedLabel(matrix.audios) ?? '—'
  const subtitle = checkedLabel(matrix.subtitles) ?? 'Off'
  const serverIndex = language.servers.findIndex(
    ({ id }) => id === language.activeServerId
  )
  const serverValue =
    serverIndex >= 0
      ? `Server ${serverIndex + 1}`
      : 'Automatic · changes if it does not load'
  const prefs = prefsProps.prefs
  const styleValue = prefs?.subtitles
    ? `${prefs.subtitles.font} · ${prefs.subtitles.size} %`
    : ''
  return {
    crumb: `Episode · E${String(number).padStart(2, '0')}`,
    groups: [
      {
        title: 'This episode',
        rows: [
          row(
            'language',
            IconLanguage,
            'Audio and subtitles',
            `${audio} · ${subtitle}`
          ),
          row('quality', IconBadgeHd, 'Quality', qualityValue(quality.quality)),
          row('enhance', IconSparkles, 'Image enhancement', enhance.value, {
            isActive: enhance.isActive,
          }),
          row('rate', IconGauge, 'Speed', rateValue(rate.rate)),
        ],
      },
      {
        title: 'Preferences',
        rows: [
          row(
            'playback',
            IconAdjustments,
            'Playback',
            'Next episode, skip, resume'
          ),
        ],
      },
      {
        title: 'Advanced',
        rows: [
          row('server', IconServer, 'Video server', serverValue, {
            isDashed: true,
          }),
        ],
      },
    ],
    views: buildEpisodeViews({ tickets, matrix, styleValue, prefsProps }),
  }
}
