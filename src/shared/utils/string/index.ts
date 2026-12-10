/**
 * String normalization helpers for slugs, search keys, and display-safe values.
 *
 * @module shared/utils/string
 * @remarks
 * Currently exposes {@link normalizeString} for stripping punctuation and optional slugification.
 *
 * @see {@link module:shared/utils/string/normalize-string-util}
 */

export {
  type NormalizeStringOptions,
  normalizeString,
} from './normalize-string-util'
export { stripTrailingSlashes } from './trailing-slash-util'
export { containsLike, escapeLike } from './escape-like-util'
export { slugify } from './slugify-util'
export { compareCodePoints } from './compare-util'
