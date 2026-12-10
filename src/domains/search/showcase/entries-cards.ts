/**
 * Showcase entries for the search result cards.
 *
 * @module domains/search/showcase/entries-cards
 * @remarks
 * Fixture-only, like the rest of the search entries. Control names are dot
 * paths into the single `character` prop.
 *
 * @see {@link module:pages/showcase}
 */
import SearchCharacterCard from '@search/components/search-character-card/search-character-card.astro'
import { searchCharacterCardFixture } from '@search/fixtures'
import { SEARCH_CARD_CAST_ROLES } from '@search/constants'
import type { ShowcaseEntry } from '@components/showcase'
import { searchVoiceActorSchema } from '@search/schemas/catalog-search-card-schema'
import { z } from 'zod'

const animeSchema = z
  .object({ malId: z.number(), title: z.string() })
  .nullable()

/** Result cards of the search grids. */
export const searchCardShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'search-character-card',
    title: 'SearchCharacterCard',
    owner: 'search',
    summary:
      'Round-portrait character tile: name, Japanese voice actor, cast role.',
    component: SearchCharacterCard,
    fixture: { character: searchCharacterCardFixture },
    controls: [
      { name: 'character.name', label: 'Name', kind: 'text' },
      {
        name: 'character.role',
        label: 'Role',
        kind: 'select',
        options: SEARCH_CARD_CAST_ROLES,
      },
      { name: 'character.imageUrl', label: 'Image URL', kind: 'text' },
      {
        name: 'character.voiceActors',
        label: 'Voice actors (JSON)',
        kind: 'json',
        schema: z.array(searchVoiceActorSchema),
      },
      {
        name: 'character.anime',
        label: 'Best-known anime (JSON)',
        kind: 'json',
        schema: animeSchema,
      },
    ],
    presets: [
      { label: 'no cast', values: { 'character.voiceActors': '[]' } },
      { label: 'no anime', values: { 'character.anime': 'null' } },
    ],
    stageClass: 'max-w-40',
  },
]
