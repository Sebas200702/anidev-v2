/**
 * JSON-LD graphs of the artist (and its tabs) and song pages.
 *
 * @module domains/music/utils/page-meta/json-ld
 */
import type { ArtistDetail } from '@music/types'
import {
  buildArtistSlug,
  buildArtistTabHref,
  type ArtistTab,
} from '@music/utils/artist-page-tab'
import {
  buildEntityBreadcrumb,
  buildJsonLdGraph,
  buildMusicRecordingJsonLd,
  buildPersonJsonLd,
} from '@seo/utils/json-ld'
import { getOgTabLabel } from '@seo/utils/og-image/tab-label'
import { buildArtistDescription } from './util'

/** Input of {@link buildArtistPageJsonLd}. */
export interface ArtistPageJsonLdInput {
  baseUrl: string
  artist: ArtistDetail
  slug: string
  tab: ArtistTab
}

/** `Person` + `BreadcrumbList` of an artist page or tab. */
export const buildArtistPageJsonLd = ({
  baseUrl,
  artist,
  slug,
  tab,
}: ArtistPageJsonLdInput) => {
  const path = buildArtistTabHref({ id: artist.id, slug, tab: 'overview' })
  const tabLabel = tab === 'overview' ? undefined : getOgTabLabel('artist', tab)
  return buildJsonLdGraph([
    buildPersonJsonLd({
      baseUrl,
      url: path,
      name: artist.name,
      description: buildArtistDescription(artist.name),
      imagePath: artist.imageUrl,
      sameAs: artist.links.map(({ href }) => href),
    }),
    buildEntityBreadcrumb({
      baseUrl,
      section: 'artist',
      entity: { name: artist.name, path },
      tab: tabLabel
        ? {
            name: tabLabel,
            path: buildArtistTabHref({ id: artist.id, slug, tab }),
          }
        : undefined,
    }),
  ])
}

/** Input of {@link buildSongPageJsonLd}. */
export interface SongPageJsonLdInput {
  baseUrl: string
  /** Canonical song path. */
  href: string
  title: string
  coverPath: string
  artists: { id: number; name: string }[]
}

/** `MusicRecording` + `BreadcrumbList` of a song page. */
export const buildSongPageJsonLd = ({
  baseUrl,
  href,
  title,
  coverPath,
  artists,
}: SongPageJsonLdInput) =>
  buildJsonLdGraph([
    buildMusicRecordingJsonLd({
      baseUrl,
      url: href,
      title,
      coverPath,
      artists: artists.map(({ id, name }) => ({
        name,
        path: buildArtistTabHref({
          id,
          slug: buildArtistSlug(name),
          tab: 'overview',
        }),
      })),
    }),
    buildEntityBreadcrumb({
      baseUrl,
      section: 'music',
      entity: { name: title, path: href },
    }),
  ])
