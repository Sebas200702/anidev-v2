/**
 * Tabler glyphs of the cards, the same components the pages render.
 *
 * @module domains/seo/services/og-image/template/icons
 * @remarks The icons are React components; they are rendered once to static
 * SVG markup and embedded as `<img>` data URIs (satori has no React
 * runtime). Each glyph, colour and stroke is memoized per process.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  IconBook,
  IconDeviceTv,
  IconMusic,
  IconPlayerPlay,
  IconStarFilled,
  IconVinyl,
  type TablerIcon,
} from '@tabler/icons-react'
import { getDetailSectionIcon } from '@anime/components/detail-section/icons'
import { getGenreIcon } from '@components/genre-tag/helpers'
import { MANGA_TAB_ICONS } from '@manga/components/manga-page/tab-icons'
import { PERSON_TAB_ICONS } from '@people/components/person-details/tab-icons'
import type { OgCard } from '../types'

const cache = new Map<string, string>()

/**
 * Data URI of a Tabler icon.
 *
 * @param Icon - Tabler component
 * @param color - Stroke (or fill, for filled icons) colour
 * @param stroke - Stroke width, as the page passes it
 */
export const iconUri = (
  Icon: TablerIcon,
  color: string,
  stroke = 2
): string => {
  const key = `${Icon.displayName}|${color}|${stroke}`
  let uri = cache.get(key)
  if (!uri) {
    const svg = renderToStaticMarkup(
      createElement(Icon, { size: 24, color, stroke })
    )
    uri = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
    cache.set(key, uri)
  }
  return uri
}

/** Glyph of a page tab, as its tab bar draws it (some pages draw none). */
export const tabIcon = (
  section: OgCard['section'],
  id: string
): TablerIcon | undefined => {
  if (section === 'anime') return getDetailSectionIcon(id)
  if (section === 'manga') return MANGA_TAB_ICONS[id]
  if (section === 'staff') return PERSON_TAB_ICONS[id]
  return undefined
}

/** Glyph of a genre tile (`GenreTag`); catalogs on the branded default. */
export const genreIcon = (name: string): TablerIcon =>
  ({ Anime: IconDeviceTv, Manga: IconBook, Music: IconMusic })[name] ??
  getGenreIcon(name)

export { IconPlayerPlay, IconStarFilled, IconVinyl, IconBook }
