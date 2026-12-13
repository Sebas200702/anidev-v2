/**
 * Builds the props of the episode bars from the stores.
 *
 * @module domains/player/components/EpisodeDockBar/use-bar-model
 * @remarks
 * One model feeds both the docked bar and the fullscreen bar, so they never
 * disagree. Previous and next are page links the dock provides.
 */
import { useEnhanceTicket } from '@player/components/EnhanceTicket'
import {
  navigateTo,
  toggleFullscreen,
} from '@player/components/MediaShell/browser'
import { languageKey } from '@player/engines/episode/languages'
import { hasDocumentPip } from '@player/engines/episode/pip'
import {
  episodeControls,
  useEpisodeSession,
} from '@player/engines/episode/session'
import { setVolume } from '@player/components/VolumeControl/volume-actions'
import { playbackControls } from '@player/services/coordinator'
import {
  useCurrentItem,
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import {
  buildDetail,
  buildHeadline,
  buildSections,
  languageTicket,
  qualityTicket,
} from '@player/utils/episode-bar'
import type { DockLinks } from '@player/utils/dock-links'
import { formatClock } from '@player/utils/format-time'
import type { EpisodeDockBarViewProps } from './EpisodeDockBarView'
import { renderEpisodePreview } from './EpisodePreview'
import { playNextEpisode } from './next-episode'
import { rememberQuality } from './remember-quality'

/** Links the page's dock provides. */
export type EpisodeDockLinks = DockLinks

const toggleMute = () =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, isMuted: !state.prefs.isMuted },
  }))

/** Props for the bar views, `null` while no item is current. */
export const useBarModel = (
  links: EpisodeDockLinks = {}
): EpisodeDockBarViewProps | null => {
  const item = useCurrentItem()
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const isMuted = usePlayerStore((state) => state.prefs.isMuted)
  const volume = usePlayerStore((state) => state.prefs.volume)
  const rate = usePlayerStore((state) => state.playback.rate)
  const qualityPref = usePlayerStore((state) => state.prefs.video.quality)
  const session = useEpisodeSession((state) => state)
  const enhance = useEnhanceTicket(session.activeHeight ?? 0)
  if (!item) return null

  const chapters = session.chapters.map(({ title, start, end }) => ({
    title,
    start,
    end,
  }))
  const bar = buildSections(chapters, duration, position)
  const selected = session.languages.find(
    (option) => languageKey(option) === session.selectedKey
  )
  const go = (href?: string) => href && navigateTo(href)
  const number = item.kind === 'episode' ? item.payload.number : 0

  return {
    headline: buildHeadline(number, item.title, item.subtitle),
    detail:
      session.notice ??
      buildDetail({
        status,
        isBuffering: session.isBuffering,
        height: session.activeHeight,
        segment: bar.segment && {
          title: bar.segment.title,
          end: bar.segment.end,
        },
      }),
    status,
    position,
    duration,
    positionLabel: formatClock(position),
    durationLabel: formatClock(duration),
    sections: bar.sections,
    skippable: bar.skippable,
    activeSection: bar.activeSection,
    renderPreview: renderEpisodePreview,
    tickets: {
      languageValue: languageTicket(selected),
      qualityValue: qualityTicket(session.quality),
      isSwitching: session.isSwitching,
      language: {
        languages: session.languages,
        selectedKey: session.selectedKey,
        subtitles: session.subtitles,
        subtitleLanguage: session.subtitleLanguage,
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
    },
    isMuted,
    volume,
    onVolume: setVolume,
    canPrevious: links.previousHref !== undefined,
    canNext: links.nextHref !== undefined,
    canPip:
      typeof document !== 'undefined' &&
      (document.pictureInPictureEnabled || hasDocumentPip(window)),
    onToggle: playbackControls.toggle,
    onSeek: playbackControls.seek,
    onPrevious: () => go(links.previousHref),
    onNext: () => playNextEpisode(links),
    onToggleMute: toggleMute,
    onPip: episodeControls.togglePip,
    onFullscreen: toggleFullscreen,
  }
}
