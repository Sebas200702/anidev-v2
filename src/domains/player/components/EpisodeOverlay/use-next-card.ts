/**
 * useNextCard — the next-episode card state and the auto-advance on end.
 *
 * @module domains/player/components/EpisodeOverlay/use-next-card
 * @remarks
 * The card shows in the episode's last seconds; its countdown is the time
 * left in the episode, and the next episode starts as soon as this one ends —
 * only with auto-play next on, and not after the viewer cancelled the card.
 * "Wait before an episode" holds it back for that many seconds after the end,
 * and after the chosen number of episodes in a row the card asks if the
 * viewer is still there instead of going on.
 */
import { useIsCasting } from '@player/cast/state'
import type { EpisodeDockLinks } from '@player/components/EpisodeDockBar'
import { playNextEpisode } from '@player/components/EpisodeDockBar/next-episode'
import { claimEnd } from '@player/services/end-claim'
import { useCurrentItem, usePlayerStore } from '@player/stores/use-player-store'
import {
  enterEpisode,
  markAutoAdvance,
  resetChain,
  shouldAskStillThere,
} from '@player/utils/episode-chain'
import type { PlaybackStatus } from '@player/types'
import {
  isNextCardDue,
  NEXT_CARD_LEAD_S,
  nextCardCountdown,
} from '@player/utils/next-card'
import { useEffect, useMemo, useRef, useState } from 'react'

/** Playback snapshot the card reads. */
interface NextCardInput {
  links: EpisodeDockLinks
  status: PlaybackStatus
  position: number
  duration: number
  /** Opens the next episode; the queue decides unless a page knows better. */
  advance?: (links: EpisodeDockLinks) => void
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
  advance = playNextEpisode,
}: NextCardInput) => {
  const [isNextDismissed, setIsNextDismissed] = useState(false)
  // With a next episode the card decides what follows the end.
  useEffect(() => {
    if (links.nextHref !== undefined) return claimEnd()
  }, [links.nextHref])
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
  const isEnded = status === 'ended'
  const isAutoNext = usePlayerStore((state) =>
    state.prefs.queue.autoNext.includes('episode')
  )
  const preferredWait = usePlayerStore((state) => state.prefs.queue.waitSeconds)
  // On a TV the next one opens at the end: the count is the time left.
  const waitSeconds = useIsCasting() ? 0 : preferredWait
  const next = nextCardCountdown(position, duration, waitSeconds)
  const askAfter = usePlayerStore((state) => state.prefs.queue.stillThereAfter)
  const uid = useCurrentItem()?.uid ?? ''
  const chain = useMemo(() => enterEpisode(uid), [uid])
  const isAsking = shouldAskStillThere(chain, askAfter)
  // Advance on the end seen here, not on mounting into an `ended` status:
  // the next page's overlay mounts while the store still reports the last
  // episode's end, and advancing then would chain episode after episode.
  const wasEnded = useRef(isEnded)
  const [isEndSeen, setIsEndSeen] = useState(false)
  const [waitLeft, setWaitLeft] = useState<number | undefined>(undefined)
  useEffect(() => {
    if (isEnded && !wasEnded.current) setIsEndSeen(true)
    if (!isEnded) setIsEndSeen(false)
    wasEnded.current = isEnded
  }, [isEnded])
  const goNextByItself = () => {
    markAutoAdvance()
    advance(links)
  }
  const isWaiting = isEndSeen && hasNextCard && isAutoNext && !isAsking
  useEffect(() => {
    if (!isWaiting) return setWaitLeft(undefined)
    if (waitSeconds === 0) return goNextByItself()
    const start = Date.now()
    setWaitLeft(waitSeconds)
    const timer = setInterval(() => {
      const left = waitSeconds - (Date.now() - start) / 1000
      if (left > 0) return setWaitLeft(left)
      clearInterval(timer)
      goNextByItself()
    }, 200)
    return () => clearInterval(timer)
  }, [isWaiting, waitSeconds])
  // The viewer pressed the card: they are there, the count starts over.
  const goNext = () => {
    resetChain()
    advance(links)
  }
  const dismiss = () => setIsNextDismissed(true)
  const shown =
    waitLeft === undefined
      ? next
      : {
          seconds: Math.ceil(waitLeft),
          remaining: waitLeft / (NEXT_CARD_LEAD_S + waitSeconds),
        }
  return {
    hasNextCard,
    next: shown,
    isAutoNext: isAutoNext && !isAsking,
    isAsking: isAsking && hasNextCard,
    goNext,
    dismiss,
  }
}
