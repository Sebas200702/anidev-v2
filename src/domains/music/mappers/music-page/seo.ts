/**
 * @module domains/music/mappers/music-page/seo
 * @remarks Title, description and share image of a song page.
 */
import { MUSIC_PAGE_DESCRIPTION_TAIL } from './constants'
import type { MusicPageData, MusicPageSeo } from './types'

type SeoSource = Pick<
  MusicPageData,
  'title' | 'href' | 'coverUrl' | 'artists' | 'kindLabel' | 'anime'
>

/**
 * Builds the SEO values: `Song - Artist - AniDev`, and a sentence saying what
 * the song is and where it plays.
 *
 * @example
 * ```typescript
 * buildMusicSeo(page).description
 * // 'Anytime Anywhere, Ending 1 de Sousou no Frieren, de milet. Escucha …'
 * ```
 */
export const buildMusicSeo = ({
  title,
  href,
  coverUrl,
  artists,
  kindLabel,
  anime,
}: SeoSource): MusicPageSeo => {
  const artistNames = artists.map(({ name }) => name).join(', ')
  const heading = [title, artistNames].filter(Boolean).join(' - ')
  const where = anime ? `${kindLabel} de ${anime.title}` : kindLabel
  const by = artistNames ? `, de ${artistNames}` : ''
  return {
    title: `${heading} - AniDev`,
    description: `${title}, ${where}${by}. ${MUSIC_PAGE_DESCRIPTION_TAIL}`,
    canonicalPath: href,
    imageUrl: coverUrl,
  }
}
