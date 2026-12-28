/**
 * The "Based on" card: the manga an anime adapts.
 *
 * @module domains/anime/components/anime-info-aside/source
 * @remarks The manga is matched by title, so the anime's title names it.
 */
import type { AnimeFullDetails } from '@anime/types'
import type { InfoGroup } from '@components/info-card/types'
import { buildMediaUrl } from '@media/mappers/media-url'

const mangaIdOf = (href: string) => Number(href.split('/')[2])

/** Empty without a manga page to link. */
export const buildSourceGroup = (
  { title, source }: AnimeFullDetails,
  href?: string
): InfoGroup => ({
  title: 'Based on',
  blocks: [
    {
      kind: 'cards',
      cards: href
        ? [
            {
              title,
              meta: source ?? 'Manga',
              href,
              imageUrl: buildMediaUrl({
                entity: 'manga',
                entity_id: mangaIdOf(href),
                type: 'cover',
                size: 'small',
              }),
            },
          ]
        : [],
    },
  ],
})
