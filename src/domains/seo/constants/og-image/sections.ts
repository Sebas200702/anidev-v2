/**
 * Sections and tabs that have an Open Graph card.
 *
 * @module domains/seo/constants/og-image/sections
 * @remarks Tab ids mirror the page tab constants of each domain (a test
 * keeps them in sync). `overview` is the bare URL and has no entry: it is
 * the entity card itself. Every other tab lists distinct content, so each
 * gets its own section heading.
 */

/** Entity sections served by `/og/<section>/<id>`. */
export const OG_SECTIONS = [
  'anime',
  'manga',
  'character',
  'staff',
  'studio',
  'magazine',
  'artist',
  'music',
] as const

export type OgSection = (typeof OG_SECTIONS)[number]

/** Entity name: the kicker when the page builder has none. */
export const OG_SECTION_LABELS: Record<OgSection, string> = {
  anime: 'Anime',
  manga: 'Manga',
  character: 'Character',
  staff: 'Staff',
  studio: 'Studio',
  magazine: 'Magazine',
  artist: 'Artist',
  music: 'Song',
}

/** Tab ids that get their own card, with the heading of their panel. */
export const OG_TAB_LABELS: Record<
  OgSection,
  Readonly<Record<string, string>>
> = {
  anime: {
    timeline: 'Watch order',
    episodes: 'Episodes',
    characters: 'Characters & Voice Actors',
    staff: 'Staff & Crew',
    music: 'Openings & Endings',
    media: 'Trailers & Media',
    related: 'Related Anime',
  },
  manga: {
    'reading-order': 'Reading order',
    chapters: 'Chapters',
    media: 'Media',
    characters: 'Characters',
    staff: 'Authors & Staff',
    related: 'Related Works',
  },
  character: {
    appearances: 'Appearances',
    voices: 'Voice Actors',
    media: 'Media',
  },
  staff: { credits: 'Credits', roles: 'Voice Roles', media: 'Media' },
  studio: { anime: 'Anime Productions', media: 'Media' },
  magazine: { series: 'Series', media: 'Media' },
  artist: {
    songs: 'Songs',
    anime: 'Anime',
    voices: 'Voice Roles',
    media: 'Media',
  },
  music: {},
}
