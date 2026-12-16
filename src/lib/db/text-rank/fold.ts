/**
 * Search folding: the one normalization applied to **both** the user query
 * (JS) and the stored text (SQL `search_fold()`), so they compare equal.
 *
 * @module lib/db/text-rank/fold
 * @remarks
 * Folding composes the text (NFC), maps every accented Latin letter to its
 * plain one (`Pokémon` → `pokemon`, `Ōkami` → `okami`), lower-cases it,
 * drops apostrophes (`Hell's` → `hells`) and turns every run of separators
 * (spaces, punctuation, symbols) into one space (`Re:Zero` → `re zero`).
 * Non-Latin scripts are kept as they are (no dakuten stripping: `ガ`).
 *
 * The SQL side is the `search_fold(text)` function created by migration
 * `0038_search_fold`, with the same character map and patterns as literals.
 * The GIN `pg_trgm` indexes of the searched columns are built on
 * `search_fold(column)`, so a folded `LIKE '%q%'` stays index-backed.
 * SQL helpers live in `fold-sql`; `text-rank-fold.test.ts` keeps the
 * migration and this module in sync.
 */

/** Code point ranges scanned for accented Latin letters. */
const LATIN_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0x00_c0, 0x02_4f], // Latin-1 Supplement, Latin Extended-A/B
  [0x1e_00, 0x1e_ff], // Latin Extended Additional (Vietnamese…)
]

/** Latin letters with no canonical decomposition, folded by hand. */
const EXTRA_FOLDS: Readonly<Record<string, string>> = {
  Ø: 'o',
  ø: 'o',
  Đ: 'd',
  đ: 'd',
  Ł: 'l',
  ł: 'l',
  Ħ: 'h',
  ħ: 'h',
  ı: 'i',
}

/** Accented letter → its plain lower-case letter. */
const buildFoldMap = (): Map<string, string> => {
  const map = new Map<string, string>()
  for (const [start, end] of LATIN_RANGES) {
    for (let code = start; code <= end; code++) {
      const letter = String.fromCodePoint(code)
      const base = letter.normalize('NFD').replaceAll(/\p{M}/gu, '')
      if (base !== letter && /^[a-z]$/i.test(base)) {
        map.set(letter, base.toLowerCase())
      }
    }
  }
  for (const [letter, plain] of Object.entries(EXTRA_FOLDS)) {
    map.set(letter, plain)
  }
  return map
}

const FOLD_MAP = buildFoldMap()

/**
 * Plain letter → every form folded to it, both cases (`e` → `éèêë…ÉÈÊË…`).
 * Used to match a folded word in raw text ({@link accentTolerantPattern}).
 */
export const ACCENTED_FORMS: Readonly<Record<string, string>> = [
  ...FOLD_MAP,
].reduce<Record<string, string>>((forms, [letter, plain]) => {
  forms[plain] = `${forms[plain] ?? ''}${letter}`
  return forms
}, {})

/**
 * Accented letters folded by `translate()` in `search_fold()`, paired
 * position by position with {@link SEARCH_FOLD_TO}.
 */
export const SEARCH_FOLD_FROM = [...FOLD_MAP.keys()].join('')

/** Plain lower-case counterparts of {@link SEARCH_FOLD_FROM}. */
export const SEARCH_FOLD_TO = [...FOLD_MAP.values()].join('')

/**
 * Regex class of the apostrophes removed outright, so `Hell's` folds to
 * `hells` rather than `hell s`.
 */
export const SEARCH_APOSTROPHE_PATTERN = String.raw`[\x27\x60\u00b4\u02bc\u2018\u2019]`

/**
 * Regex of a run of separators: ASCII controls, spaces and punctuation,
 * Latin-1 symbols, general punctuation, arrows and symbols (`★`, `♪`, `☆`),
 * CJK and full-width punctuation.
 *
 * @remarks Spelled with explicit code points (valid in both JS `u` regexes
 * and PostgreSQL AREs) instead of `[:alnum:]`, whose meaning changes with
 * the database locale.
 */
export const SEARCH_SEPARATOR_PATTERN = String.raw`[\x01-\x2f\x3a-\x40\x5b-\x60\x7b-\xbf\xd7\xf7\u2000-\u206f\u2190-\u2bff\u3000-\u303f\u30fb\uff01-\uff0f\uff1a-\uff20\uff3b-\uff40\uff5b-\uff65]+`

const apostrophes = new RegExp(SEARCH_APOSTROPHE_PATTERN, 'gu')
const separators = new RegExp(SEARCH_SEPARATOR_PATTERN, 'gu')

/**
 * Folds `value` exactly like `search_fold()` does in the database.
 *
 * @param value - Raw user text
 * @returns Lower-cased, accent-free text whose words are joined by single
 *   spaces (`''` when nothing searchable is left)
 *
 * @example
 * ```typescript
 * foldSearchText('  Pokémon: ÔTOME! ') // 'pokemon otome'
 * foldSearchText("Hell's Paradise")    // 'hells paradise'
 * ```
 */
export const foldSearchText = (value: string): string =>
  [...value.normalize('NFC')]
    .map((letter) => FOLD_MAP.get(letter) ?? letter)
    .join('')
    .toLowerCase()
    .replaceAll(apostrophes, '')
    .replaceAll(separators, ' ')
    .trim()
