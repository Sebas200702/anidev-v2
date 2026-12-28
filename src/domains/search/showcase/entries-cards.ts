/**
 * Showcase entries for the search result cards.
 *
 * @module domains/search/showcase/entries-cards
 * @remarks
 * `load` reads the characters browse page (`?id=` picks a hit on it), with the
 * fixture as fallback. Control names are dot paths into the single
 * `character` prop.
 *
 * @see {@link module:pages/showcase}
 */
import SearchCharacterCard from '@search/components/search-character-card/search-character-card.astro'
import SearchProducerCard from '@search/components/search-producer-card/search-producer-card.astro'
import { searchCharacterCardFixture } from '@search/fixtures'
import { SEARCH_CARD_CAST_ROLES } from '@search/constants'
import type { ShowcaseEntry } from '@components/showcase'
import { z } from 'zod'
import { loadCharacterCard } from './loaders-cards'

const animeSchema = z
  .object({ malId: z.number(), title: z.string() })
  .nullable()

/** Result cards of the search grids. */
export const searchCardShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'search-character-card',
    title: 'SearchCharacterCard',
    owner: 'search',
    summary: 'The character alone: name, cast role and main anime.',
    component: SearchCharacterCard,
    fixture: { character: searchCharacterCardFixture },
    load: loadCharacterCard,
    controls: [
      { name: 'character.name', label: 'Name', kind: 'text' },
      {
        name: 'character.role',
        label: 'Role',
        kind: 'select',
        options: SEARCH_CARD_CAST_ROLES,
      },
      { name: 'character.imageUrl', label: 'Image URL', kind: 'text' },
      { name: 'character.animeCount', label: 'Anime count', kind: 'number' },
      {
        name: 'character.anime',
        label: 'Best-known anime (JSON)',
        kind: 'json',
        schema: animeSchema,
      },
    ],
    presets: [
      { label: 'no image', values: { 'character.imageUrl': '' } },
      { label: 'no anime', values: { 'character.anime': 'null' } },
    ],
    stageClass: 'max-w-40',
  },
  {
    slug: 'search-producer-card',
    title: 'SearchProducerCard',
    owner: 'search',
    summary: 'Studio or magazine card: square logo, kind and title count.',
    component: SearchProducerCard,
    fixture: {
      row: {
        title: 'Toei Animation',
        tag: 'STUDIO',
        meta: '1,005 TITLES',
        imageUrl: '/placeholder.webp',
      },
    },
    controls: [
      { name: 'row.title', label: 'Name', kind: 'text' },
      { name: 'row.tag', label: 'Kind', kind: 'text' },
      { name: 'row.meta', label: 'Facts', kind: 'text' },
      { name: 'row.imageUrl', label: 'Logo URL', kind: 'text' },
    ],
    presets: [{ label: 'no logo', values: { 'row.imageUrl': '' } }],
    stageClass: 'max-w-40',
  },
]
