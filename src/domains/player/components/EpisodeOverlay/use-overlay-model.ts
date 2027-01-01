/**
 * Builds the props of the over-video overlay from the stores.
 *
 * @module domains/player/components/EpisodeOverlay/use-overlay-model
 * @remarks
 * Skip ticket (hides after 5 s, returns on pointer movement), the resume
 * ticket or card, and the next-episode card in the episode's last seconds:
 * its countdown is the time left in the episode, and the next episode
 * starts as soon as this one ends — only with auto-play next on, and not
 * after the viewer cancelled the card; with it off the card only suggests.
 */
import type { EpisodeDockLinks } from '@player/components/EpisodeDockBar'
import {
  createSkipVisibility,
  resolveSkipAction,
} from '@player/engines/episode/chapters'
import {
  episodeControls,
  useEpisodeSession,
} from '@player/engines/episode/session'
import { isInRoom } from '@player/services/room-state'
import { playbackControls } from '@player/services/coordinator'
import {
  useCurrentItem,
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { buildSections, chapterLabel } from '@player/utils/episode-bar'
import { formatClock } from '@player/utils/format-time'
import { getQueueNeighbours } from '@player/utils/queue-neighbours'
import {
  decideAutoSkip,
  getSkipMode,
  isSkipButtonShown,
} from '@player/utils/skip-policy'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { EpisodeOverlayViewProps } from './EpisodeOverlayView'
import { getNextCardContent, getResumeContent } from './next-card-content'
import { useNextCard } from './use-next-card'
import { useEpisodeQueueEnd } from './use-queue-end'
import { useResumePrompt } from './use-resume-prompt'

/** Props for the overlay view plus the pointer hook of its wrapper. */
export interface OverlayModel {
  view: EpisodeOverlayViewProps
  /** Call on pointer movement or tap. */
  onPointer: () => void
}

/**
 * Overlay props; the skip visibility timer lives here.
 * @param advance - Opens the next episode where the queue does not (TV mode)
 */
export const useOverlayModel = (
  links: EpisodeDockLinks,
  advance?: (links: EpisodeDockLinks) => void
): OverlayModel => {
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const session = useEpisodeSession((state) => state)
  const current = useCurrentItem()
  const queued = usePlayerStore((state) => getQueueNeighbours(state.queue).next)
  const [isSkipVisible, setIsSkipVisible] = useState(false)
  const skip = useMemo(() => createSkipVisibility(setIsSkipVisible), [])
  useEffect(() => skip.dispose, [skip])

  const { segment } = buildSections(session.chapters, duration, position)
  const segmentKey = segment ? `${segment.title}:${segment.start}` : undefined
  useEffect(() => {
    if (segmentKey) skip.enter(segmentKey)
    else skip.leave()
  }, [segmentKey, skip])

  const { prompt, savedAt } = session.resume
  const { ask, setIsAskHeld } = useResumePrompt(prompt)
  const { hasNextCard, next, isAutoNext, isAsking, goNext, dismiss } =
    useNextCard({
      links,
      status,
      position,
      duration,
      advance,
    })

  useEpisodeQueueEnd(links, status, position, duration, session.chapters)

  const label = segment ? chapterLabel(segment.title) : undefined
  const action = segment
    ? resolveSkipAction(
        { text: segment.title, endTime: segment.end },
        duration,
        links.nextHref
      )
    : undefined
  const onSkip = () =>
    action?.kind === 'next-episode'
      ? goNext()
      : playbackControls.seek(segment?.end ?? 0)
  const skipMode = usePlayerStore((state) =>
    getSkipMode(state.prefs.video, segment?.title)
  )
  const skippedKey = useRef<string | undefined>(undefined)
  useEffect(() => {
    // One person's preference never moves a whole room.
    if (isInRoom()) return
    if (!decideAutoSkip(skipMode, segmentKey, skippedKey.current)) return
    skippedKey.current = segmentKey
    onSkip()
  })

  return {
    onPointer: skip.pointerMoved,
    view: {
      skip:
        isSkipVisible && label && isSkipButtonShown(skipMode)
          ? { segment: label.toLowerCase(), onSkip }
          : undefined,
      restart:
        prompt === 'ticket'
          ? { onRestart: episodeControls.restartFromStart }
          : undefined,
      resumeCard:
        prompt === 'ask'
          ? {
              savedLabel: formatClock(savedAt),
              ...getResumeContent(current),
              seconds: ask.seconds,
              remaining: ask.remaining,
              onContinue: episodeControls.dismissResume,
              onRestart: episodeControls.restartFromStart,
              onHold: setIsAskHeld,
            }
          : undefined,
      nextCard: hasNextCard
        ? {
            ...getNextCardContent(links, advance ? undefined : queued),
            seconds: next.seconds,
            remaining: next.remaining,
            isAuto: isAutoNext,
            isAsking,
            onPlay: goNext,
            onCancel: dismiss,
          }
        : undefined,
    },
  }
}
