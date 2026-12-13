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
  sub: 'Sin subtítulos separados en este episodio.',
  hardsub: 'Sin hardsub en este episodio.',
  dub: 'Sin doblaje en este episodio.',
}

export const REASON_NEEDS_DUB = 'Requiere modo DUB'
export const REASON_NEEDS_ORIGINAL = 'Requiere modo SUB o HARDSUB'
export const REASON_HARDSUB_ON = 'Los subtítulos están integrados en el video'
export const REASON_DUB_NO_SUBTITLES = 'El doblaje no incluye subtítulos'

export const LABEL_SUBTITLES_OFF = 'Desactivados'
