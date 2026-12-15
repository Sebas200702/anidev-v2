/**
 * useNextCard — the next-episode card state and the auto-advance on end.
 *
 * @module domains/player/components/EpisodeOverlay/use-next-card
 * @remarks
 * The card shows in the episode's last seconds; its countdown is the time
 * left in the episode, and the next episode starts as soon as this one ends —
 * only with auto-play next on, and not after the viewer cancelled the card.
 */
import type { EpisodeDockLinks } from '@player/components/EpisodeDockBar'
import { playNextEpisode } from '@player/components/EpisodeDockBar/next-episode'
import { usePlayerStore } from '@player/stores/use-player-store'
import type { PlaybackStatus } from '@player/types'
import { isNextCardDue, nextCardCountdown } from '@player/utils/next-card'
import { useEffect, useRef, useState } from 'react'

/** Playback snapshot the card reads. */
interface NextCardInput {
  links: EpisodeDockLinks
  status: PlaybackStatus
  position: number
  duration: number
}

/**
 * Next-card visibility, countdown and actions.
 *
 * @param input - The episode links and the playback snapshot.
 */
export const useNextCard = ({
  links,
  status,
  position,
  duration,
}: NextCardInput) => {
  const [isNextDismissed, setIsNextDismissed] = useState(false)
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
  const dismiss = () => setIsNextDismissed(true)
  return { hasNextCard, next, isAutoNext, goNext, dismiss }
}
