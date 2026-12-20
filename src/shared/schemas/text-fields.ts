/**
 * Bounded building blocks for write schemas (ids, counters, text).
 *
 * @module shared/schemas/text-fields
 * @remarks
 * Postgres rejects NUL bytes and `integer` columns stop at int32, so both
 * must be refused at the request edge with a 400 instead of surfacing as a
 * database error. Use these for WRITE schemas only; read schemas keep
 * validating whatever is already stored.
 */
import { z } from 'zod'
import { INT32_MAX } from './constants'

/** Longest display name / family name, matching the forms' `maxlength`. */
export const PERSON_NAME_MAX = 80

/** Longest email address (RFC 5321 path limit). */
export const EMAIL_MAX = 254

/** Longest opaque id accepted in a URL path. */
export const PATH_ID_MAX = 128

// biome-ignore lint/suspicious/noControlCharactersInRegex: this is the point
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/

const noControlChars = (value: string) => !CONTROL_CHARS.test(value)
const CONTROL_MESSAGE = 'Must not contain control characters'

/** Single-line text without control characters (NUL included). */
export const singleLineText = (max: number) =>
  z.string().max(max).refine(noControlChars, CONTROL_MESSAGE)

/** Trimmed, non-empty person name, at most {@link PERSON_NAME_MAX}. */
export const personNameField = z
  .string()
  .trim()
  .min(1)
  .max(PERSON_NAME_MAX)
  .refine(noControlChars, CONTROL_MESSAGE)

/** Trimmed family name (may be empty), at most {@link PERSON_NAME_MAX}. */
export const familyNameField = z
  .string()
  .trim()
  .max(PERSON_NAME_MAX)
  .refine(noControlChars, CONTROL_MESSAGE)

/** Email address, at most {@link EMAIL_MAX} characters. */
export const emailField = z.email().max(EMAIL_MAX)

/** Opaque id taken from a URL path (user ids). */
export const pathIdField = z
  .string()
  .min(1)
  .max(PATH_ID_MAX)
  .refine(noControlChars, CONTROL_MESSAGE)

/** Positive integer id that fits an int32 column. */
export const idField = z.number().int().positive().max(INT32_MAX)

/** Non-negative integer counter that fits an int32 column. */
export const countField = z.number().int().min(0).max(INT32_MAX)
