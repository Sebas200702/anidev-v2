/**
 * @module domains/auth/constants
 */

/** Length of a new password. Sign-in also accepts older, shorter ones. */
export const PASSWORD_MIN_LENGTH = 12
export const PASSWORD_MAX_LENGTH = 128

/** Lowest zxcvbn score (0–4) of a new password. */
export const PASSWORD_MIN_SCORE = 3
