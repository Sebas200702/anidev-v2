/**
 * The companies of an anime: studios with their logo, producers, licensors.
 *
 * @module domains/anime/components/anime-info-aside/made-by
 */
import type { AnimeFullDetails } from '@anime/types'
import type { InfoGroup } from '@components/info-card/types'
import { buildMediaUrl } from '@media/mappers/media-url'
import { buildNamedEntityHref } from '@utils/entity-route'

const companiesOf = (
  producers: AnimeFullDetails['producers'],
  wanted: string
) => [
  ...new Map(
    producers
      .filter(({ role }) => role === wanted)
      .map(({ name, malId }) => [
        malId,
        { name, malId, href: buildNamedEntityHref('studio', malId, name) },
      ])
  ).values(),
]

export const buildMadeByGroup = ({
  producers,
}: AnimeFullDetails): InfoGroup => ({
  title: 'Made by',
  blocks: [
    {
      kind: 'cards',
      cards: companiesOf(producers, 'studio').map(({ name, malId, href }) => ({
        title: name,
        meta: 'Studio',
        href,
        isLogo: true,
        imageUrl: buildMediaUrl({
          entity: 'studio',
          entity_id: malId,
          type: 'logo',
        }),
      })),
    },
    {
      kind: 'words',
      label: 'Producers',
      words: companiesOf(producers, 'producer').map(({ name, href }) => ({
        name,
        href,
      })),
    },
    {
      kind: 'words',
      label: 'Licensed by',
      words: companiesOf(producers, 'licensor').map(({ name, href }) => ({
        name,
        href,
      })),
    },
  ],
})
