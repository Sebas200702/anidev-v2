/**
 * The episode settings models (language, quality, speed, enhance) built
 * from the episode session: they feed the settings aside and the fullscreen
 * tickets.
 *
 * @module domains/player/components/EpisodeDockBar/build-tickets
 */
import type { EnhanceTicketProps } from '@player/components/enhance-ticket'
import { episodeControls } from '@player/engines/episode/session'
import type { EpisodeSession } from '@player/engines/episode/session'
import type { QualityPref } from '@player/types'
import { languageTicket, qualityTicket } from '@player/utils/episode-bar'
import type { EpisodeTicketsProps } from './settings-models'
import { rememberQuality } from './remember-quality'

export interface TicketsInput {
  session: EpisodeSession
  selected?: { kind: string; language: string }
  rate: number
  qualityPref: QualityPref
  enhance: EnhanceTicketProps
}

export const buildTickets = ({
  session,
  selected,
  rate,
  qualityPref,
  enhance,
}: TicketsInput): EpisodeTicketsProps => ({
  languageValue: languageTicket(selected),
  qualityValue: qualityTicket(session.quality),
  isSwitching: session.isSwitching,
  language: {
    languages: session.languages,
    selectedKey: session.selectedKey,
    isSubtitleOff: session.isSubtitleOff,
    originalLabel: session.originalLabel,
    servers: session.servers,
    activeServerId: session.activeServerId,
    onSelectLanguage: episodeControls.selectLanguage,
    onSelectSubtitle: episodeControls.selectSubtitle,
    onSelectServer: episodeControls.selectServer,
  },
  quality: {
    heights: session.qualityOptions.map((option) => option.height),
    quality: session.quality,
    remembered: qualityPref.mode,
    onRemember: (mode) =>
      rememberQuality(mode, session.activeHeight ?? undefined),
    onSelect: (choice) =>
      episodeControls.selectQuality(
        choice === 'auto'
          ? 'auto'
          : (session.qualityOptions.find((o) => o.height === choice) ?? {
              height: choice,
            })
      ),
  },
  rate: { rate, onSelect: episodeControls.setRate },
  enhance,
})
