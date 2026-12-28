/**
 * The anime a manga was adapted into.
 *
 * @module domains/manga/components/manga-page/adapted-group
 * @remarks The first ones only; the Related section lists them all.
 */
import type { InfoGroup } from '@components/info-card/types'
import type { MangaPage } from '@manga/services/manga-page'
import { buildCatalogHref } from '@utils/entity-route'

const SHOWN = 3

export const buildAdaptedGroup = ({ relatedAnime }: MangaPage): InfoGroup => ({
  title: 'Adapted into',
  blocks: [
    {
      kind: 'cards',
      cards: relatedAnime.slice(0, SHOWN).map((anime) => ({
        title: anime.title,
        meta: [
          anime.type,
          anime.episodes ? `${anime.episodes} episodes` : '',
          anime.year > 0 ? String(anime.year) : '',
        ]
          .filter(Boolean)
          .join(' · '),
        href: buildCatalogHref('anime', anime.malId, anime.title),
        imageUrl: anime.smallImageUrl || anime.imageUrl,
      })),
    },
  ],
})
