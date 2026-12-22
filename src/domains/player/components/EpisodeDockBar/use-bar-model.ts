/**
 * Builds the props of the episode bars from the stores.
 *
 * @module domains/player/components/EpisodeDockBar/use-bar-model
 * @remarks
 * One model feeds both the docked bar and the fullscreen bar, so they never
 * disagree. Previous and next are page links the dock provides.
 */
import { useEnhanceTicket } from '@player/components/enhance-ticket'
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
import {
  setVolume,
  toggleMute,
} from '@player/components/VolumeControl/volume-actions'
import { dispatch } from '@player/commands'
import { useRoomSession } from '@player/services/room-session'
import { playbackControls } from '@player/services/coordinator'
import {
  useCurrentItem,
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { selectCanNext } from '@player/stores/use-player-store/selectors'
import {
  buildDetail,
  buildEpisodeSummary,
  buildHeadline,
  buildSections,
} from '@player/utils/episode-bar'
import type { DockLinks } from '@player/utils/dock-links'
import { formatClock, formatDuration } from '@player/utils/format-time'
import type { EpisodeDockBarViewProps } from './EpisodeDockBarView'
import { renderEpisodePreview } from './EpisodePreview'
import { playNextEpisode } from './next-episode'
import { buildTickets } from './build-tickets'

/** Links the page's dock provides. */
export type EpisodeDockLinks = DockLinks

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
  const locked = useRoomSession((state) => state.locked)
  const isRoom = useRoomSession((state) => state.room !== null)
  const canNextInRoom = usePlayerStore(selectCanNext)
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

  // In a room the shared queue decides what comes before and after.
  const skip = isRoom
    ? {
        canPrevious: true,
        canNext: canNextInRoom,
        onPrevious: () => dispatch({ type: 'previous', positionSeconds: 0 }),
        onNext: () => dispatch({ type: 'next', reason: 'user' }),
      }
    : {
        canPrevious: links.previousHref !== undefined,
        canNext: links.nextHref !== undefined,
        onPrevious: () => go(links.previousHref),
        onNext: () => playNextEpisode(links),
      }

  return {
    locked,
    ...skip,
    headline: buildHeadline(number, item.title, item.subtitle),
    detail:
      session.notice ??
      buildDetail({
        isBuffering: session.isBuffering,
        height: session.activeHeight,
        status: status === 'paused' ? 'playing' : status,
        segment: bar.segment && {
          title: bar.segment.title,
          end: bar.segment.end,
        },
      }),
    summary: buildEpisodeSummary({
      option: selected,
      isSubtitleOff: session.isSubtitleOff,
      quality: session.quality,
      rate,
    }),
    status,
    position,
    duration,
    positionLabel: formatClock(position),
    durationLabel: formatDuration(duration),
    sections: bar.sections,
    skippable: bar.skippable,
    activeSection: bar.activeSection,
    renderPreview: renderEpisodePreview,
    tickets: buildTickets({ session, selected, rate, qualityPref, enhance }),
    isMuted,
    volume,
    onVolume: setVolume,
    canPip:
      typeof document !== 'undefined' &&
      (document.pictureInPictureEnabled || hasDocumentPip(window)),
    onToggle: playbackControls.toggle,
    onSeek: playbackControls.seek,
    onToggleMute: toggleMute,
    onPip: episodeControls.togglePip,
    onFullscreen: toggleFullscreen,
  }
}
