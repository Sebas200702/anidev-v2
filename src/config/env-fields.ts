/**
 * Reusable Zod field builders and key sets for {@link module:config/env}.
 *
 * @module config/env-fields
 * @remarks
 * Docker Compose forwards unset variables as empty strings (`${VAR:-}`), so
 * every optional field treats `''` as unset.
 */
import { z } from 'zod'

const emptyAsUnset = (value: unknown) => (value === '' ? undefined : value)

/** Optional credential: an empty string counts as unset. */
export const optionalSecret = z.preprocess(
  emptyAsUnset,
  z.string().min(1).optional()
)

/** Optional URL: an empty string counts as unset. */
export const optionalUrl = z.preprocess(emptyAsUnset, z.url().optional())

/** Optional mail server: `smtp://` (STARTTLS) or `smtps://` (TLS). */
export const optionalSmtpUrl = z.preprocess(
  emptyAsUnset,
  z.url({ protocol: /^smtps?$/ }).optional()
)

/**
 * String with a fallback used when the variable is unset or empty.
 *
 * @param fallback - Value applied when the variable is missing
 */
export const withDefault = (fallback: string) =>
  z.preprocess(emptyAsUnset, z.string().default(fallback))

/**
 * `true`/`false` (any case); unset or empty falls back to `fallback`.
 * Anything else fails fast instead of silently picking a mode.
 *
 * @param fallback - Value when the variable is missing
 */
export const optionalBoolean = (fallback: boolean) =>
  z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() !== ''
        ? value.trim().toLowerCase()
        : undefined,
    z
      .enum(['true', 'false'])
      .optional()
      .transform((value) => (value === undefined ? fallback : value === 'true'))
  )

/** Storage variables that must be set together (or all left empty). */
export const STORAGE_KEYS = [
  'S3_ENDPOINT',
  'S3_BUCKET',
  'S3_ACCESS_KEY_ID',
  'S3_SECRET_ACCESS_KEY',
  'S3_PUBLIC_URL',
] as const

/** Pairs of variables that only work together. */
export const PAIRED_KEYS = [
  ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
  ['DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET'],
  ['TWITCH_CLIENT_ID', 'TWITCH_CLIENT_SECRET'],
  ['GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET'],
  ['SMTP_URL', 'EMAIL_FROM'],
] as const

/**
 * Miruro `PUBLIC_PROXY_OBF_KEY` verbatim from the watch SSR bootstrap env,
 * captured 2026-12-08 (`sidecar/app/unseal.py` in the scraper repo). Public
 * obfuscation material, not a secret — overridable through `MIRURO_SEAL_KEY`
 * when the scraper canary reports an upstream rotation.
 */
export const DEFAULT_MIRURO_SEAL_KEY = 'a54d389c18527d9fd3e7f0643e27edbe'

/** Optional positive integer; an empty string counts as unset. */
export const optionalPositiveInt = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.coerce.number().int().positive().optional()
)

/** Miruro seal key: 32 hex chars; an empty string falls back to the default. */
export const miruroSealKey = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z
    .string()
    .regex(/^[0-9a-fA-F]{32}$/, 'Must be 32 hex chars (16 bytes)')
    .default(DEFAULT_MIRURO_SEAL_KEY)
)
