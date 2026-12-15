/**
 * useResumePrompt — the resume ticket timer and the resume card countdown.
 *
 * @module domains/player/components/EpisodeOverlay/use-resume-prompt
 * @remarks
 * The ticket dismisses itself after {@link RESUME_TICKET_MS}; the ask card
 * counts down {@link RESUME_ASK_MS} unless the viewer holds it.
 */
import { RESUME_ASK_MS, RESUME_TICKET_MS } from '@player/constants'
import { episodeControls } from '@player/engines/episode/session'
import { useEffect, useState } from 'react'
import { useCountdown } from './use-countdown'

/**
 * Runs the resume prompt timers.
 *
 * @param prompt - The session's resume prompt.
 * @returns The ask countdown and the setter that holds it.
 */
export const useResumePrompt = (prompt: string) => {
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
  return { ask, setIsAskHeld }
}
