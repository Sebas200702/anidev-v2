/**
 * Canonical application error codes shared across domains, HTTP layers, and client contracts.
 *
 * @module shared/errors/codes
 * @remarks
 * Codes are stable string literals used on {@link BaseError.code}, in JSON error bodies, and for
 * client-side branching. HTTP status is determined by error **class** and code subsets in
 * {@link mapErrorToHttp}, not by encoding status into the code string.
 *
 * @see {@link ErrorCode} — union type of all code values
 * @see {@link mapErrorToHttp} — which codes map to 404 vs 401 vs 500
 */

import { CORE_ERROR_CODES } from './codes-core'
import { FEATURE_ERROR_CODES } from './codes-features'

/** Stable string identifiers for application errors. */
export const ErrorCodes = {
  ...CORE_ERROR_CODES,
  ...FEATURE_ERROR_CODES,
} as const

/**
 * Union of all string literal values in {@link ErrorCodes}.
 *
 * @remarks
 * Use as the type for `code` fields on errors and API contracts so new codes are added in one place.
 */
export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes]
