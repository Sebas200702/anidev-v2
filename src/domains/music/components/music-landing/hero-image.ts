/**
 * Candidates of the featured sleeve, shared by the hero and its preload.
 *
 * @module domains/music/components/music-landing/hero-image
 */
import { mediaWidthsUpTo } from '@utils/media-variant'

export const HERO_SLEEVE_SIZES = '(min-width: 700px) 31vw, 230px'
/** The ladder `SongArt` draws from. */
export const HERO_SLEEVE_WIDTHS = mediaWidthsUpTo(640)
