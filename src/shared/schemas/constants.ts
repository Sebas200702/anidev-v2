/**
 * Shared numeric bounds for request schemas.
 *
 * @module shared/schemas/constants
 */

/** Largest value a Postgres `integer` column accepts (`2^31 - 1`). */
export const INT32_MAX = 2_147_483_647

/** Smallest value a Postgres `integer` column accepts (`-2^31`). */
export const INT32_MIN = -2_147_483_648

/** Most bytes of settings an account keeps. */
export const MAX_SETTINGS_BYTES = 16_384
