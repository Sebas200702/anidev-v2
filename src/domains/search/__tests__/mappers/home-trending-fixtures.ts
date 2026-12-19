/**
 * Shared fixtures for the home trending mapper tests.
 *
 * @module domains/search/__tests__/mappers/home-trending-fixtures
 */

/** Two related works used by the catalog mappers that list "works". */
export const works = [
  { malId: 11, title: 'A' },
  { malId: 12, title: 'B' },
]

/**
 * Flattens a dossier entry's fields into a key → value record.
 *
 * @param entry - Mapped dossier entry.
 * @returns Field values keyed by label.
 */
export const fieldOf = (entry: { fields: { key: string; value: string }[] }) =>
  Object.fromEntries(entry.fields.map(({ key, value }) => [key, value]))
