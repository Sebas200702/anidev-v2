/**
 * Entity page titles in the page language.
 *
 * @module shared/i18n/translate/title
 * @remarks
 * Titles are composed in English by the SEO builders (and reused by JSON-LD);
 * only the known kind or tab word at their end is translated, never the name.
 */
import type { Locale } from '@shared/i18n/locales'

const KINDS: Record<string, string> = {
  Character: 'Personaje',
  'Anime Staff': 'Staff de anime',
  'Anime Studio': 'Estudio de anime',
  'Manga Magazine': 'Revista de manga',
  'Anime Music Artist': 'Artista de música de anime',
}

const TABS: Record<string, string> = {
  'Watch order': 'Orden para ver',
  Episodes: 'Episodios',
  'Characters & Voice Actors': 'Personajes y actores de voz',
  'Staff & Crew': 'Staff y equipo',
  'Openings & Endings': 'Openings y endings',
  'Trailers & Media': 'Tráileres y multimedia',
  'Related Anime': 'Anime relacionado',
  'Reading order': 'Orden de lectura',
  Chapters: 'Capítulos',
  Media: 'Multimedia',
  Characters: 'Personajes',
  'Authors & Staff': 'Autores y staff',
  'Related Works': 'Obras relacionadas',
  Appearances: 'Apariciones',
  'Voice Actors': 'Actores de voz',
  Credits: 'Créditos',
  'Voice Roles': 'Papeles de voz',
  'Anime Productions': 'Producciones de anime',
  Series: 'Series',
  Songs: 'Canciones',
}

const BRAND = ' - AniDev'
const HOME: Record<string, string> = {
  'AniDev - Discover Anime, Manga & Anime Music':
    'AniDev - Descubre anime, manga y música de anime',
}
const byLength = Object.keys(TABS).sort((a, b) => b.length - a.length)

export const localizeTitle = (
  locale: Locale | undefined,
  title: string
): string => {
  if (locale !== 'es-419') return title
  if (HOME[title]) return HOME[title]
  if (!title.endsWith(BRAND)) return title
  const head = title.slice(0, -BRAND.length)
  const dash = head.lastIndexOf(' - ')
  const kind = dash < 0 ? undefined : KINDS[head.slice(dash + 3)]
  if (kind) return `${head.slice(0, dash)} - ${kind}${BRAND}`
  const tab = byLength.find((label) => head.endsWith(` ${label}`))
  return tab ? `${head.slice(0, -tab.length - 1)}: ${TABS[tab]}${BRAND}` : title
}

/** `Image for …`, the alt text mappers build (and cache) in English. */
export const localizeAlt = (locale: Locale | undefined, alt: string): string =>
  locale === 'es-419'
    ? alt
        .replace(/^Image for Episode (\d+)/, 'Imagen del episodio $1')
        .replace(/^Image for /, 'Imagen de ')
    : alt
