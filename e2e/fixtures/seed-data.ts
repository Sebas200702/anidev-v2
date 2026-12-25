/**
 * Canonical E2E seed dataset — the single source of truth shared by the seed
 * script and the specs, so assertions always match what was inserted.
 *
 * @module e2e/fixtures/seed-data
 * @remarks
 * Ids live in a high, reserved range (`999_000_xxx`) that real MAL data never
 * uses, so upserts are safe against both a fresh CI database and the developer's
 * populated local database.
 */

/** A deterministic anime row (only `malId`/`title` are required by the schema). */
export interface SeedAnime {
  malId: number
  title: string
  type: string
  status: string
  score: number
  year: number
  season: string | null
  rating: string | null
  /** MAL members; the anime sitemap lists only popular enough titles. */
  members?: number
}

/** Distinctive substring both seeded anime share — used as the search `query`. */
export const SEED_ANIME_QUERY = 'E2E Seed Anime'

/** Primary seeded anime id, asserted directly in list/search specs. */
export const SEED_ANIME_MAL_ID = 999_000_001

/** Genre linked only to the primary seeded anime (taxonomy e2e). */
export const SEED_GENRE_NAME = 'E2ESeedGenre'
export const SEED_GENRE_MAL_ID = 999_000_011

export const SEED_ANIME: SeedAnime[] = [
  {
    malId: SEED_ANIME_MAL_ID,
    title: 'E2E Seed Anime Alpha',
    type: 'TV',
    status: 'Finished Airing',
    score: 8.5,
    year: 2020,
    season: 'spring',
    rating: null,
    // Above the sitemap floor (`SITEMAP_ANIME_MIN_MEMBERS`), so
    // `e2e/api/seo.spec.ts` finds this anime in an `anime-*.xml` page.
    members: 1000,
  },
  {
    malId: 999_000_002,
    title: 'E2E Seed Anime Beta',
    type: 'Movie',
    status: 'Finished Airing',
    score: 7.1,
    year: 2021,
    season: null,
    rating: null,
  },
  // Backs `anime-list.integration.test.ts`: a `pg_trgm` search for "cowboy"
  // must return a title containing "cowboy bebop", ranked first by relevance.
  // A fresh CI database has no real MAL data, so this row makes that assertion
  // deterministic; locally it simply co-exists with the real Cowboy Bebop.
  {
    malId: 999_000_003,
    title: 'Cowboy Bebop',
    type: 'TV',
    status: 'Finished Airing',
    score: 8.75,
    year: 1998,
    season: 'spring',
    rating: 'R - 17+ (violence & profanity)',
  },
  // Backs the same file's "safe parental variant excludes adult" assertion:
  // the `safe` variant must filter this `Rx - Hentai` row out entirely, so its
  // presence makes the exclusion test meaningful even on an otherwise-empty DB.
  {
    malId: 999_000_004,
    title: 'E2E Seed Adult Title',
    type: 'OVA',
    status: 'Finished Airing',
    score: 6.0,
    year: 2019,
    season: null,
    rating: 'Rx - Hentai',
  },
]

/** A minimal music row (schema requires `id` + `type`). */
export interface SeedMusic {
  id: number
  title: string
  type: string
}

export const SEED_MUSIC: SeedMusic[] = [
  { id: 999_000_001, title: 'E2E Seed Song', type: 'OP' },
]

/**
 * Rows behind the theme links of `animeFullFixture` (music ids 1, 2 and 3).
 *
 * @remarks
 * `/showcase?component=anime-music` falls back to that fixture when the
 * default anime (MAL id 1) is not in the database, as in CI. Its theme cards
 * open `/music/<id>`, which answers 404 without a row. Inserted with
 * `DO NOTHING`, so a populated dev database keeps its real tracks.
 */
export const SEED_FIXTURE_THEMES: SeedMusic[] = [
  { id: 1, title: 'Tank!', type: 'OP' },
  { id: 2, title: 'The Real Folk Blues', type: 'ED' },
  { id: 3, title: 'Blue', type: 'ED' },
]

/** A minimal episode row for the episode catalog API specs. */
export interface SeedEpisode {
  number: number
  title: string
  synopsis: string
}

/** Episodes of {@link SEED_ANIME_MAL_ID}; `/episodes` asserts this order and count. */
export const SEED_EPISODES: SeedEpisode[] = [
  { number: 1, title: 'E2E Episode One', synopsis: 'First seeded episode.' },
  { number: 2, title: 'E2E Episode Two', synopsis: 'Second seeded episode.' },
  { number: 3, title: 'E2E Episode Three', synopsis: 'Third seeded episode.' },
]

/**
 * Forwarded client IP for the episode routes' own rate-limit bucket.
 *
 * @remarks
 * The suite shares one egress IP and the general `/api` budget; episode
 * requests (warmup + spec) use this bucket instead. RFC 5737 documentation
 * range, so it never collides with a real client.
 */
export const EPISODES_RATE_LIMIT_IP = '198.51.100.7'

/** Seeded printed work: list, detail, `/full` and `/api/search?type=manga`. */
export const SEED_MANGA_MAL_ID = 999_000_101
export const SEED_MANGA_TITLE = 'E2E Seed Manga'
/** Alternative title only reachable through `manga_title_synonym`. */
export const SEED_MANGA_SYNONYM = 'E2E Printed Synonym'

/**
 * Forwarded client IP for the manga spec's own rate-limit bucket (RFC 5737
 * documentation range), so it does not consume the shared `/api` budget.
 */
export const MANGA_RATE_LIMIT_IP = '198.51.100.8'

/** Seeded studio credited on {@link SEED_ANIME_MAL_ID} and {@link SEED_MANGA_MAL_ID}. */
export const SEED_PRODUCER_MAL_ID = 999_000_201
export const SEED_PRODUCER_NAME = 'E2E Seed Studio'

/**
 * Forwarded client IP for the SEO and producer specs' own rate-limit bucket
 * (RFC 5737 documentation range).
 */
export const CATALOG_RATE_LIMIT_IP = '198.51.100.9'

/** Seeded character: main cast of {@link SEED_ANIME_MAL_ID}. */
export const SEED_CHARACTER_MAL_ID = 999_000_301
export const SEED_CHARACTER_NAME = 'E2E Seed Character'

/**
 * Seeded person: Japanese voice of the seeded character, director of the
 * seeded anime and artist of the first seeded theme.
 */
export const SEED_PERSON_MAL_ID = 999_000_401
export const SEED_PERSON_NAME = 'E2E Seed Person'

/**
 * Forwarded client IP of the catalog warmup in `global-setup.ts`, so priming
 * the lazy route chunks does not spend the specs' rate-limit budget
 * (RFC 5737 documentation range).
 */
export const WARMUP_RATE_LIMIT_IP = '198.51.100.10'
