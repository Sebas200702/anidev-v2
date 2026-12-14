/**
 * The episode settings detail views by id.
 *
 * @module domains/player/components/SettingsAside/trees/episode-view-map
 */
import type { EpisodeTicketsProps } from '@player/components/EpisodeDockBar/settings-models'
import { EnhanceMenuContent } from '@player/components/EnhanceTicket/EnhanceMenuContent'
import {
  ShortcutsSection,
  SubtitlesSection,
} from '@player/components/PrefsPanel/OtherSections'
import {
  PlaybackSection,
  type PrefsSectionProps,
} from '@player/components/PrefsPanel/PlaybackSection'
import { PLAYBACK_RATES } from '@player/constants'
import type { LanguageChoices } from '@player/engines/episode/matrix'
import type { SettingsViewSpec } from '../types'
import { LanguageView, QualityView, RateView } from './episode-views'
import { ServerView } from './ServerView'

export interface EpisodeViewsInput {
  tickets: EpisodeTicketsProps
  matrix: LanguageChoices
  styleValue: string
  prefsProps: PrefsSectionProps
}

export const buildEpisodeViews = ({
  tickets: { language, quality, rate, enhance },
  matrix,
  styleValue,
  prefsProps,
}: EpisodeViewsInput): Record<string, SettingsViewSpec> => ({
  language: {
    title: 'Audio and subtitles',
    render: () => (
      <LanguageView props={language} matrix={matrix} styleValue={styleValue} />
    ),
  },
  'subtitle-style': {
    title: 'Subtitle style',
    render: () => <SubtitlesSection {...prefsProps} />,
  },
  quality: { title: 'Quality', render: () => <QualityView {...quality} /> },
  enhance: {
    title: 'Image enhancement',
    render: () => (
      <EnhanceMenuContent
        menu={enhance.menu}
        notice={enhance.notice}
        onChoose={enhance.onChoose}
        onOpenSettings={enhance.onOpenSettings}
      />
    ),
  },
  rate: {
    title: 'Speed',
    render: () => (
      <RateView
        rates={PLAYBACK_RATES}
        rate={rate.rate}
        onSelect={rate.onSelect}
      />
    ),
  },
  playback: {
    title: 'Playback',
    render: () => <PlaybackSection {...prefsProps} />,
  },
  server: {
    title: 'Video server',
    render: () => <ServerView props={language} />,
  },
  shortcuts: {
    title: 'Keyboard shortcuts',
    render: () => <ShortcutsSection />,
  },
})
