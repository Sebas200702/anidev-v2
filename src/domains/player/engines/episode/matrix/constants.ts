/**
 * Plain-language copy of the language matrix.
 *
 * @module domains/player/engines/episode/matrix/constants
 */
import type { EpisodeMode } from './types'

/** Modes in the order the tabs show them. */
export const MODE_ORDER: readonly EpisodeMode[] = ['sub', 'hardsub', 'dub']

/** Why a mode tab is disabled. */
export const MODE_REASONS: Record<EpisodeMode, string> = {
  sub: 'No separate subtitles in this episode.',
  hardsub: 'No hardsub in this episode.',
  dub: 'No dub in this episode.',
}

export const REASON_NEEDS_DUB = 'Requires DUB mode'
export const REASON_NEEDS_ORIGINAL = 'Requires SUB or HARDSUB mode'
export const REASON_HARDSUB_ON = 'Subtitles are built into the video'
export const REASON_DUB_NO_SUBTITLES = 'The dub has no subtitles'

export const REASON_OTHER_CUT = 'Different cut: it would drift from the room'

export const LABEL_SUBTITLES_OFF = 'Desactivados'
