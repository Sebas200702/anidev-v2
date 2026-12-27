/**
 * @module lib/db/schemas/character
 *
 * Character entity tables: core profile fields keyed by an internal character
 * id and nickname aliases for search matching and display variants.
 *
 * @remarks
 * `character.mal_id` is the opaque internal key (URLs, cascading FKs and the
 * public `malId` field depend on it). It equals the MyAnimeList id only for
 * MAL-sourced rows; external ids live in
 * {@link module:lib/db/schemas/character-external}.
 * Characters link to anime via {@link module:lib/db/schemas/anime-relations.animeCharacter}
 * and to voice actors via {@link module:lib/db/schemas/character-relations}.
 * Nicknames cascade-delete with the parent character.
 *
 * @see {@link module:lib/db/schemas/character-media} for character images
 * @see {@link module:lib/db/schemas/character-relations} for voice actor links
 */
import { sql } from 'drizzle-orm'
import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { searchFoldIndex } from './search-fold-index'

/**
 * Character profile (`character` table) keyed by the internal character id.
 *
 * **Key columns:**
 * - `malId` — Primary key; internal character id. Holds the MAL character id
 *   for MAL-sourced rows only; read external ids from `character_external`.
 * - `name` — Primary display name (required).
 * - `nameKanji` — Optional Japanese script name: the character's native name.
 * - `about` — Biography or description text.
 * - `birthday` — Partial date text; see the column comment.
 * - `isSafe` — Stored parental floor, maintained by database triggers (never
 *   written by the app): `true` unless the character has appearances and every
 *   one of them is an adult anime or manga (`anime.is_adult` /
 *   `manga.is_adult`). A character with no appearance is safe. The provisional
 *   `Personaje <id>` name rule is NOT part of the flag; callers add it.
 */
export const character = pgTable(
  'character',
  {
    malId: integer('mal_id').primaryKey(),
    name: text('name').notNull(),
    nameKanji: text('name_kanji'),
    about: text('about'),
    /**
     * @deprecated Use `character_external.anilist_id`
     * ({@link module:lib/db/schemas/character-external}); dropped in a later
     * migration.
     */
    anilistId: integer('anilist_id'),
    /** `Male` / `Female` / `Non-binary` (AniList). */
    gender: text('gender'),
    dateOfBirth: timestamp('date_of_birth', { withTimezone: true }),
    bloodType: text('blood_type'),
    /**
     * Birthday as text, like `staff.birthday`: `YYYY-MM-DD`, `YYYY-MM`,
     * `YYYY`, or `--MM-DD` for a day without a year.
     */
    birthday: text('birthday'),
    /** Altura en cm y peso en kg (AniList). */
    height: integer('height'),
    weight: integer('weight'),
    /** Edad declarada en la ficha de AniList (texto: "17", "23-25"). */
    age: text('age'),
    /** Puestos como favorito en AniList (mide popularidad del personaje). */
    favorites: integer('favorites'),
    hairColor: text('hair_color'),
    eyeColor: text('eye_color'),
    isSafe: boolean('is_safe').default(true).notNull(),
  },
  (t) => [
    index('character_favorites_mal_id_idx').on(
      t.favorites.desc().nullsLast(),
      t.malId
    ),
    /** Sitemap shape: visible, non-provisional characters in id order. */
    index('character_safe_mal_id_idx')
      .on(t.malId)
      .where(sql`${t.isSafe} AND ${t.name} NOT LIKE 'Personaje %'`),
    searchFoldIndex('character_name_fold_trgm_idx', t.name),
    index('character_name_kanji_trgm_idx').using(
      'gin',
      t.nameKanji.op('gin_trgm_ops')
    ),
  ]
)

/**
 * Alternate nicknames (`character_nickname` table) for a character.
 *
 * **Key columns:**
 * - `characterId` — FK to {@link character.malId}; cascade on delete.
 * - `nickname` — Alias string; unique per `(characterId, nickname)`.
 */
export const characterNickname = pgTable(
  'character_nickname',
  {
    id: serial('id').primaryKey(),
    characterId: integer('character_id')
      .notNull()
      .references(() => character.malId, { onDelete: 'cascade' }),
    nickname: text('nickname').notNull(),
  },
  (t) => [
    uniqueIndex('character_nickname_unique').on(t.characterId, t.nickname),
  ]
)
