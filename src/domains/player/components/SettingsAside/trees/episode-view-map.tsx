/**
 * The episode settings detail views by id.
 *
 * @module domains/player/components/SettingsAside/trees/episode-view-map
 */
import { clientText } from '@shared/i18n/translate/client'
import type { EpisodeTicketsProps } from '@player/components/EpisodeDockBar/settings-models'
import {
  ShortcutsSection,
  SubtitlesSection,
} from '@player/components/PrefsPanel/OtherSections'
import { PLAYBACK_RATES } from '@player/constants'
import type { LanguageChoices } from '@player/engines/episode/matrix'
import type { SettingsViewSpec } from '@player/components/SettingsAside/types'
import { buildEnhanceViews } from '@player/components/SettingsAside/views/enhance-views'
import {
  PlaybackView,
  type PrefsViewProps,
} from '@player/components/SettingsAside/views/PlaybackView'
import { LanguageView, QualityView, RateView } from './episode-views'
import { ServerView } from './ServerView'

export interface EpisodeViewsInput {
  tickets: EpisodeTicketsProps
  matrix: LanguageChoices
  styleValue: string
  prefsProps: PrefsViewProps
}

export const buildEpisodeViews = ({
  tickets: { language, quality, rate, enhance },
  matrix,
  styleValue,
  prefsProps,
}: EpisodeViewsInput): Record<string, SettingsViewSpec> => ({
  language: {
    title: clientText('Audio and subtitles'),
    render: () => (
      <LanguageView props={language} matrix={matrix} styleValue={styleValue} />
    ),
  },
  'subtitle-style': {
    title: clientText('Subtitle style'),
    render: () => <SubtitlesSection {...prefsProps} />,
  },
  quality: {
    title: clientText('Quality'),
    render: () => <QualityView {...quality} />,
  },
  ...buildEnhanceViews(enhance),
  rate: {
    title: clientText('Speed'),
    render: () => (
      <RateView
        rates={PLAYBACK_RATES}
        rate={rate.rate}
        onSelect={rate.onSelect}
      />
    ),
  },
  playback: {
    title: clientText('Playback'),
    render: () => <PlaybackView {...prefsProps} />,
  },
  server: {
    title: clientText('Video server'),
    render: () => <ServerView props={language} />,
  },
  shortcuts: {
    title: clientText('Keyboard shortcuts'),
    render: () => <ShortcutsSection />,
  },
})
