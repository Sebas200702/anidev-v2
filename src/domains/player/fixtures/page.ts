/**
 * Fixtures of the player page blocks (item context and parent entity card).
 *
 * @module domains/player/fixtures/page
 * @remarks Values copied from the local catalog (Sousou no Frieren, episode 7)
 * so the showcase reads like a real page when no service is reachable.
 */

/** Episode 7 of Sousou no Frieren as the item context block receives it. */
export const itemContextFixture = {
  kind: 'episode',
  aspect: 'video',
  kicker: 'This episode · E07',
  title: 'Like a Fairy Tale',
  imageUrl: '',
  progress: 0.53,
  meta: [
    { icon: 'calendar', label: '20 Oct 2023' },
    { icon: 'clock', label: '24 min' },
    { icon: 'progress', label: 'Watched 53%' },
  ],
  description:
    "After reflecting on the transient nature of the past as it exists in people's collective memories, Frieren unexpectedly runs into a sworn enemy.",
} as const

/** Sousou no Frieren as the parent entity card of its episode page. */
export const parentEntityFixture = {
  kind: 'anime',
  title: 'Sousou no Frieren',
  altTitle: "Frieren: Beyond Journey's End",
  href: '/anime/52991',
  imageUrl: '',
  meta: [
    { icon: 'star', label: '9.24', tone: 'accent' },
    { icon: 'rank', label: 'Rank #1' },
    { icon: 'tv', label: 'TV · 28 eps' },
    { icon: 'calendar', label: 'Fall 2023' },
    { icon: 'studio', label: 'Madhouse' },
  ],
  genres: ['Drama', 'Fantasy', 'Adventure'],
  synopsis:
    "During their decade-long quest to defeat the Demon King, the members of the hero's party—Himmel himself, the priest Heiter, the dwarf warrior Eisen, and the elven mage Frieren—forge bonds through adventures and battles.",
} as const
