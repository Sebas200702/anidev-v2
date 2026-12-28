/**
 * Detects blocked artwork, in code and in SQL.
 *
 * @module domains/media/utils/unsafe-artwork/util
 */
import { matchesProviderFile } from '@media/utils/provider-placeholder'
import { UNSAFE_ARTWORK_RULES } from './constants'

/** @returns `true` for a file of {@link UNSAFE_ARTWORK_RULES} */
export const isUnsafeArtworkUrl = (src: string): boolean =>
  matchesProviderFile(src, UNSAFE_ARTWORK_RULES)

const literal = (value: string) => value.replaceAll('.', String.raw`\.`)

/** {@link isUnsafeArtworkUrl} as a regular expression, for `src !~ …`. */
export const UNSAFE_ARTWORK_SRC_PATTERN = UNSAFE_ARTWORK_RULES.map(
  ({ host, files }) =>
    String.raw`^https?://([^/]*\.)?${literal(host)}/([^?#]*/)?(${[...files].map(literal).join('|')})([?#]|$)`
).join('|')
