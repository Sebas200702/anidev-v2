/**
 * Constants of the search relevance ranking.
 *
 * @module lib/db/text-rank/constants
 */

/** Most query words that take part in the word tiers (longer input is cut). */
export const SEARCH_MAX_WORDS = 8

/**
 * Accented characters folded by `translate()` on the SQL side, paired
 * position by position with {@link UNACCENTED_CHARACTERS}. The `unaccent`
 * extension is not installed, so the common Latin diacritics of romanized
 * titles and names are folded by hand.
 */
export const ACCENTED_CHARACTERS = 'áàâäãåāéèêëēíìîïīóòôöõōúùûüūñçýÿ'

/** Plain counterparts of {@link ACCENTED_CHARACTERS}. */
export const UNACCENTED_CHARACTERS = 'aaaaaaaeeeeeiiiiioooooouuuuuncyy'

/** POSIX class of the characters that make up a word. */
export const WORD_CHARACTER_CLASS = '[:alnum:]'

/** Regex of a run of non-word characters (word separators). */
export const WORD_SEPARATOR_PATTERN = `[^${WORD_CHARACTER_CLASS}]+`

/**
 * Regex anchor of a word start (PostgreSQL ARE `\m`). Several times faster
 * than an explicit `(^|[^[:alnum:]])` group on the per-row hot path.
 */
export const WORD_START = String.raw`\m`

/** Regex anchor of a word end (PostgreSQL ARE `\M`). */
export const WORD_END = String.raw`\M`

/** Tier of a row found only indirectly (e.g. through its anime's title). */
export const INDIRECT_MATCH_TIER = 4

/** Tier of a row whose text merely contains the query. */
export const CONTAINS_MATCH_TIER = 3
