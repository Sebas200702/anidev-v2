/**
 * Media placeholder plates of the cards.
 *
 * @module domains/seo/services/og-image/template/plates
 * @remarks The very files `/media` serves when an entity has no image
 * (`public/placeholders/*.svg`, copied next to the fonts and inlined at
 * build time): the hatch, the muted mark, the corner ticks and the glyph.
 * The card shows the plate the page shows, never an invented monogram.
 */
import animePoster from '@/assets/og/placeholders/anime-poster.svg?raw'
import characterPortrait from '@/assets/og/placeholders/character-portrait.svg?raw'
import mangaCover from '@/assets/og/placeholders/manga-cover.svg?raw'
import musicCover from '@/assets/og/placeholders/music-cover.svg?raw'
import staffPhoto from '@/assets/og/placeholders/staff-photo.svg?raw'
import studioLogo from '@/assets/og/placeholders/studio-logo.svg?raw'
import type { OgCard } from '@seo/services/og-image/types'

const toDataUri = (svg: string): string =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

const PLATES: Record<OgCard['section'], string> = {
  anime: toDataUri(animePoster),
  manga: toDataUri(mangaCover),
  character: toDataUri(characterPortrait),
  staff: toDataUri(staffPhoto),
  artist: toDataUri(staffPhoto),
  studio: toDataUri(studioLogo),
  magazine: toDataUri(studioLogo),
  music: toDataUri(musicCover),
  default: toDataUri(studioLogo),
}

/** Plate of a section, as a data URI. */
export const plateUri = (section: OgCard['section']): string => PLATES[section]

/** The song cover plate (theme rows). */
export const SONG_PLATE_URI = PLATES.music
