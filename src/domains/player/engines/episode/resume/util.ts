/**
 * Real resume decision (E13).
 *
 * @module domains/player/engines/episode/resume/util
 */
import {
  RESUME_END_MARGIN_SECONDS,
  RESUME_MIN_SECONDS,
} from '@player/constants'
import type { ResumePref } from '@player/types'

/** How the viewer is told about the resume. */
export type ResumePrompt = 'none' | 'ticket' | 'ask'

/** Outcome of {@link resolveResume}. */
export interface ResumePlan {
  /** Position to load at, in seconds. */
  startAt: number
  /** Saved position the prompts refer to (0 when there is none to offer). */
  savedAt: number
  prompt: ResumePrompt
}

/**
 * @param pref - `prefs.video.resume`
 * @param savedSeconds - Saved progress, 0 when unknown
 * @param duration - Episode length when known (0 otherwise)
 * @remarks
 * `auto` resumes and shows a short "Desde el inicio" ticket; `ask` loads at
 * the saved position but holds playback and shows the compact card (continue
 * or start over; the countdown continues);
 * `start` always starts over. Progress that is too short or at the very end
 * counts as nothing to resume.
 */
export const resolveResume = (
  pref: ResumePref,
  savedSeconds: number,
  duration = 0
): ResumePlan => {
  const isFinished =
    duration > 0 && savedSeconds >= duration - RESUME_END_MARGIN_SECONDS
  const hasProgress = savedSeconds >= RESUME_MIN_SECONDS && !isFinished
  if (!hasProgress || pref === 'start')
    return { startAt: 0, savedAt: 0, prompt: 'none' }
  return {
    startAt: savedSeconds,
    savedAt: savedSeconds,
    prompt: pref === 'ask' ? 'ask' : 'ticket',
  }
}
