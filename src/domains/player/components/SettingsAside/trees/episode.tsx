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
import { clientText } from '@shared/i18n/translate/client'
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
import {
  buildCastGroups,
  buildCastViews,
  type CastSettingsInput,
} from '@player/components/SettingsAside/views/cast-views'
import { buildEpisodeViews } from './episode-view-map'
import { qualityValue, rateValue, row } from './labels'

export interface EpisodeSettingsInput {
  number: number
  tickets: EpisodeTicketsProps
  prefsProps: PrefsViewProps
  /** Set while a TV plays the episode. */
  cast?: CastSettingsInput
}

const checkedLabel = (entries: { label: string; isChecked: boolean }[]) =>
  entries.find(({ isChecked }) => isChecked)?.label

const enhanceRow = ({ value, isActive }: EpisodeTicketsProps['enhance']) =>
  row('enhance', IconSparkles, clientText('Image enhancement'), value, {
    isActive,
  })

export const buildEpisodeSettingsTree = ({
  number,
  tickets,
  prefsProps,
  cast,
}: EpisodeSettingsInput): SettingsTree => {
  const { language, quality, rate, enhance } = tickets
  const matrix = buildLanguageChoices({
    languages: language.languages,
    selectedKey: language.selectedKey,
    offKeys: language.offKeys,
    isSubtitleOff: language.isSubtitleOff ?? false,
    originalLabel: language.originalLabel ?? clientText('Japanese'),
  })
  const audio = checkedLabel(matrix.audios) ?? '—'
  const subtitle = checkedLabel(matrix.subtitles) ?? clientText('Off')
  const serverIndex = language.servers.findIndex(
    ({ id }) => id === language.activeServerId
  )
  const serverValue =
    serverIndex >= 0
      ? clientText('Server {number}', { number: serverIndex + 1 })
      : clientText('Automatic · changes if it does not load')
  const prefs = prefsProps.prefs
  const styleValue = prefs?.subtitles
    ? `${prefs.subtitles.font} · ${prefs.subtitles.size} %`
    : ''
  return {
    crumb: clientText('Episode · E{number}', {
      number: String(number).padStart(2, '0'),
    }),
    groups: [
      ...buildCastGroups(cast),
      {
        title: clientText('This episode'),
        rows: [
          row(
            'language',
            IconLanguage,
            clientText('Audio and subtitles'),
            `${audio} · ${subtitle}`
          ),
          row(
            'quality',
            IconBadgeHd,
            clientText('Quality'),
            qualityValue(quality.quality)
          ),
          // The TV draws the video itself: the filters cannot reach it.
          ...(cast ? [] : [enhanceRow(enhance)]),
          row('rate', IconGauge, clientText('Speed'), rateValue(rate.rate)),
        ],
      },
      {
        title: clientText('Preferences'),
        rows: [
          row(
            'playback',
            IconAdjustments,
            clientText('Playback'),
            clientText('Next episode, skip, resume')
          ),
        ],
      },
      {
        title: clientText('Advanced'),
        rows: [
          row('server', IconServer, clientText('Video server'), serverValue, {
            isDashed: true,
          }),
        ],
      },
    ],
    views: {
      ...buildEpisodeViews({ tickets, matrix, styleValue, prefsProps }),
      ...buildCastViews(cast),
    },
  }
}
