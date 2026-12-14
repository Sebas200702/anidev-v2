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
import { playNextEpisode } from '@player/components/EpisodeDockBar/next-episode'
import { RESUME_ASK_MS, RESUME_TICKET_MS } from '@player/constants'
import {
  createSkipVisibility,
  resolveSkipAction,
} from '@player/engines/episode/chapters'
import {
  episodeControls,
  useEpisodeSession,
} from '@player/engines/episode/session'
import { playbackControls } from '@player/services/coordinator'
import {
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { buildSections, chapterLabel } from '@player/utils/episode-bar'
import { formatClock } from '@player/utils/format-time'
import { isNextCardDue, nextCardCountdown } from '@player/utils/next-card'
import { decideAutoSkip, isSkipButtonShown } from '@player/utils/skip-policy'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { EpisodeOverlayViewProps } from './EpisodeOverlayView'
import { useCountdown } from './use-countdown'

/** Props for the overlay view plus the pointer hook of its wrapper. */
export interface OverlayModel {
  view: EpisodeOverlayViewProps
  /** Call on pointer movement or tap over the player. */
  onPointer: () => void
}

/** Overlay props; the skip visibility timer lives here. */
export const useOverlayModel = (links: EpisodeDockLinks): OverlayModel => {
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const session = useEpisodeSession((state) => state)
  const [isSkipVisible, setIsSkipVisible] = useState(false)
  const [isNextDismissed, setIsNextDismissed] = useState(false)
  const skip = useMemo(() => createSkipVisibility(setIsSkipVisible), [])
  useEffect(() => skip.dispose, [skip])

  const { segment } = buildSections(session.chapters, duration, position)
  const segmentKey = segment ? `${segment.title}:${segment.start}` : undefined
  useEffect(() => {
    if (segmentKey) skip.enter(segmentKey)
    else skip.leave()
  }, [segmentKey, skip])

  const { prompt, savedAt } = session.resume
  useEffect(() => {
    if (prompt !== 'ticket') return
    const timer = setTimeout(episodeControls.dismissResume, RESUME_TICKET_MS)
    return () => clearTimeout(timer)
  }, [prompt])
  const [isAskHeld, setIsAskHeld] = useState(false)
  const ask = useCountdown(
    RESUME_ASK_MS,
    prompt === 'ask',
    episodeControls.dismissResume,
    isAskHeld
  )
  useEffect(() => {
    if (prompt !== 'ask') setIsAskHeld(false)
  }, [prompt])
  const isNextDue = isNextCardDue({
    status,
    position,
    duration,
    hasNext: links.nextHref !== undefined,
  })
  useEffect(() => {
    if (!isNextDue) setIsNextDismissed(false)
  }, [isNextDue])
  // Mounted into the previous episode's end (a page change): no card until
  // this episode's playback reports a status of its own.
  const isStaleEnd = useRef(status === 'ended')
  if (status !== 'ended') isStaleEnd.current = false
  const hasNextCard = isNextDue && !isNextDismissed && !isStaleEnd.current
  const goNext = () => playNextEpisode(links)
  const next = nextCardCountdown(position, duration)
  const isEnded = status === 'ended'
  const isAutoNext = usePlayerStore(
    (state) => state.prefs.video.autoEnqueueNext
  )
  // Advance on the end seen here, not on mounting into an `ended` status:
  // the next page's overlay mounts while the store still reports the last
  // episode's end, and advancing then would chain episode after episode.
  const wasEnded = useRef(isEnded)
  // biome-ignore lint/correctness/useExhaustiveDependencies: fires on the end, once
  useEffect(() => {
    const hasJustEnded = isEnded && !wasEnded.current
    wasEnded.current = isEnded
    if (hasJustEnded && hasNextCard && isAutoNext) goNext()
  }, [isEnded])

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
  const skipMode = usePlayerStore((state) => state.prefs.video.skipSegments)
  const skippedKey = useRef<string | undefined>(undefined)
  useEffect(() => {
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
              seconds: ask.seconds,
              remaining: ask.remaining,
              onContinue: episodeControls.dismissResume,
              onRestart: episodeControls.restartFromStart,
              onHold: setIsAskHeld,
            }
          : undefined,
      nextCard: hasNextCard
        ? {
            number: links.nextNumber ?? 0,
            title: links.nextTitle ?? '',
            imageUrl: links.nextImageUrl,
            seconds: next.seconds,
            remaining: next.remaining,
            isAuto: isAutoNext,
            onPlay: goNext,
            onCancel: () => setIsNextDismissed(true),
          }
        : undefined,
    },
  }
}
