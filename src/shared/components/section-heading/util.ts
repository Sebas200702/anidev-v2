/**
 * Pure helpers of the section heading.
 *
 * @module shared/components/section-heading/util
 */
import type { PixelEmblemName } from '@components/pixel-emblem'
import { SECTION_EMBLEM_FALLBACK, SECTION_EMBLEMS } from './constants'

/**
 * The emblem a section draws.
 *
 * @param kanji - Japanese word of the section
 * @returns The emblem of that word, or the fallback
 */
export const getSectionEmblem = (kanji?: string): PixelEmblemName =>
  kanji && Object.hasOwn(SECTION_EMBLEMS, kanji)
    ? SECTION_EMBLEMS[kanji]
    : SECTION_EMBLEM_FALLBACK
