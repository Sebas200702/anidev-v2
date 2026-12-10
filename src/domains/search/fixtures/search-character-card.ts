/**
 * Bootstrap fixture for the {@link SearchCharacterCard} component.
 *
 * @module domains/search/fixtures/search-character-card
 * @remarks
 * Typed as the domain type so a schema change breaks the build here first.
 * Used by the showcase only — never by a component.
 */
import type { CharacterSearchCard } from '@search/services/catalog-search'

/** A main character with a Japanese and an English voice actor. */
export const searchCharacterCardFixture: CharacterSearchCard = {
  malId: 184947,
  name: 'Frieren',
  nameKanji: 'フリーレン',
  imageUrl: '/placeholder.webp',
  favorites: 40000,
  role: 'Main',
  anime: { malId: 52991, title: 'Sousou no Frieren' },
  animeCount: 5,
  voiceActors: [
    { name: 'Tanezaki, Atsumi', language: 'Japanese' },
    { name: 'Rodak, Mallorie', language: 'English' },
  ],
}
