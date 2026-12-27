/**
 * Image selection for the karaoke backdrop.
 *
 * @module domains/player/components/LyricsStage/karaoke-backdrop
 * @remarks
 * Chain: the anime's background (the media pipeline's preferred slot, the
 * same art the detail hero uses) -> the song cover -> none (the token
 * gradient of the stage shows). Both sit under a heavy blur, so only small
 * copies are requested; `/media` URLs get a resized variant and other hosts
 * are used as they are.
 */
import type { LyricsBackground } from '@player/services/lyrics'
import { toSizedMediaUrl } from '@shared/utils/media-variant'
import { withMediaRevision } from '@utils/media-revision'

/** Width in px of the anime background copy (sharp enough at 24px blur). */
export const BACKDROP_ANIME_WIDTH = 1280

/** Width in px of the cover copy (blurred, so detail is wasted). */
export const BACKDROP_COVER_WIDTH = 160

/** What the backdrop can draw from. */
export interface BackdropSource {
  animeId?: number
  artworkUrl?: string
}

/** Semantic `/media` path of an anime's background, preferred slot. */
const getAnimeBackdropPath = (animeId: number): string =>
  withMediaRevision(`/media/anime/${animeId}/background/1`)

/** Candidate URLs in fallback order; empty when there is nothing to draw. */
export const getBackdropCandidates = (source: BackdropSource): string[] => {
  const urls: string[] = []
  if (source.animeId && source.animeId > 0)
    urls.push(
      toSizedMediaUrl(
        getAnimeBackdropPath(source.animeId),
        BACKDROP_ANIME_WIDTH
      )
    )
  if (source.artworkUrl)
    urls.push(toSizedMediaUrl(source.artworkUrl, BACKDROP_COVER_WIDTH))
  return urls
}

/** How strongly the backdrop is drawn. */
export interface BackdropLook {
  blurPx: number
  scale: number
  saturate: number
  /** Surface opacity (%) at the header and bottom bar edges. */
  edgeScrim: number
  /** Surface opacity (%) over the whole picture. */
  baseScrim: number
  /** Surface opacity (%) of the darkening behind the lyric column. */
  columnScrim: number
}

/** `vivid` is the default; `subtle` keeps the earlier heavier look. */
export const BACKDROP_LOOKS: Record<
  Exclude<LyricsBackground, 'off'>,
  BackdropLook
> = {
  vivid: {
    blurPx: 24,
    scale: 1.08,
    saturate: 1.2,
    edgeScrim: 60,
    baseScrim: 18,
    columnScrim: 60,
  },
  subtle: {
    blurPx: 64,
    scale: 1.2,
    saturate: 1.2,
    edgeScrim: 85,
    baseScrim: 75,
    columnScrim: 0,
  },
}

/** Look for a preference value; `undefined` draws no backdrop. */
export const getBackdropLook = (
  background: LyricsBackground
): BackdropLook | undefined =>
  background === 'off' ? undefined : BACKDROP_LOOKS[background]

const scrim = (percent: number) =>
  `color-mix(in oklab, var(--color-surface) ${percent}%, transparent)`

/** Inline styles of the image and the two scrims for a look. */
export const getBackdropStyles = (look: BackdropLook) => ({
  image: {
    filter: `blur(${look.blurPx}px) saturate(${look.saturate})`,
    transform: `scale(${look.scale})`,
  },
  base: { backgroundColor: scrim(look.baseScrim) },
  edges: {
    backgroundImage: `linear-gradient(to bottom, ${scrim(look.edgeScrim)}, transparent 22%, transparent 78%, ${scrim(look.edgeScrim)})`,
  },
  column: {
    backgroundImage: `linear-gradient(to right, transparent 8%, ${scrim(look.columnScrim)} 24%, ${scrim(look.columnScrim)} 76%, transparent 92%)`,
  },
})
