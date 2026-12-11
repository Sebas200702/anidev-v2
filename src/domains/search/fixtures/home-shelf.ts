/**
 * Sample cards for the non-anime home shelves.
 *
 * @module domains/search/fixtures/home-shelf
 * @remarks
 * Only the fields the row mappers read (`MangaCard` / `MusicCard` subsets).
 * The showcase passes them as JSON with the `shelf.kind` presets: switching
 * the kind alone keeps the anime cards, which the music mapper drops. Used
 * by the showcase only — never by a component.
 */

/** Manga list cards (book covers). */
export const homeShelfMangaItemsFixture = Object.entries({
  1: 'Monster',
  2: 'Berserk',
  13: 'One Piece',
}).map(([malId, title]) => ({
  malId: Number(malId),
  title,
  type: 'Manga',
  status: 'Publishing',
  score: 8.5,
  imageUrl: `/media/manga/${malId}/cover/large`,
  smallImageUrl: `/media/manga/${malId}/cover/small`,
}))

/** Anime theme cards (ranked square tiles). */
export const homeShelfMusicItemsFixture = [1, 2, 3].map((id) => ({
  id,
  title: `Opening ${id}`,
  typeCode: 'OP',
  artists: [{ name: 'Seatbelts' }],
  anime: { malId: 1, title: 'Cowboy Bebop' },
}))
