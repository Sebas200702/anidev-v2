/**
 * @module config/env-schema
 *
 * Zod schema of the server-side environment variables. Parsed once by
 * `@config/env`.
 */
import { isAbsolute } from 'node:path'
import { z } from 'zod'
import {
  optionalSecret,
  optionalBoolean,
  optionalSmtpUrl,
  optionalUrl,
  PAIRED_KEYS,
  STORAGE_KEYS,
  withDefault,
  DEFAULT_MIRURO_SEAL_KEY,
} from '@config/env-fields'

/**
 * Zod schema defining required and optional environment variables.
 *
 * @remarks
 * Exported only for `@config/env`; consumers use the parsed `env` object, so
 * validation cannot be bypassed at import time.
 *
 * @property NODE_ENV - Runtime mode; defaults to `'development'`.
 * @property DATABASE_URL - PostgreSQL connection URL (must be valid URL).
 * @property REDIS_URL - Redis/Dragonfly connection URL (must be valid URL).
 * @property SENTRY_DSN - Optional Sentry/Rustrak DSN; monitoring no-ops when absent.
 * @property PUBLIC_SENTRY_DSN - Optional browser DSN baked at build time (`import.meta.env`); only its origin reaches the CSP.
 * @property APP_BASE_URL - Public origin used as Better Auth base URL and SEO canonical.
 * @property BETTER_AUTH_SECRET - Session signing secret; minimum 32 characters.
 * @property LOG_LEVEL - Optional Pino/log level; one of trace through fatal.
 * @property GOOGLE_CLIENT_ID - Optional Google OAuth client id; set together
 *   with `GOOGLE_CLIENT_SECRET` to enable Google sign-in.
 * @property GOOGLE_CLIENT_SECRET - Optional Google OAuth client secret.
 * @property MAL_CLIENT_ID - Optional MyAnimeList API client id; without it
 *   MAL list import answers `404 PROVIDER_NOT_CONFIGURED`.
 * @property S3_ENDPOINT - Optional S3-compatible endpoint (R2, MinIO); the
 *   `S3_*` storage set is all-or-none and enables profile image uploads.
 * @property S3_REGION - Storage region; defaults to `'auto'`.
 * @property S3_FORCE_PATH_STYLE - Path-style requests; `true` (MinIO) unless
 *   set to `'false'` (R2).
 * @property MEDIA_CACHE_DIR - Optional absolute directory of the optimized
 *   `/media` disk cache; defaults to `<tmpdir>/anidev-optimized`. Mount a
 *   persistent volume here so the cache survives deploys.
 * @property MEDIA_CACHE_BUDGET_MB - Optional disk cache budget in MiB
 *   (positive integer); defaults to 512 in the cache.
 * @property STREAM_SIGNING_SECRET - Optional HMAC secret for signed
 *   `/api/stream` URLs; unset leaves streaming disabled (the route answers
 *   `404 STREAM_NOT_CONFIGURED`, the deploy never crashes).
 * @property MIRURO_SEAL_KEY - Miruro seal key (32 hex chars = 16 bytes) used
 *   to unseal cached source `src` tokens; defaults to the key captured from
 *   the miruro SSR bundle on 2026-12-08 (streaming runbook in
 *   `src/domains/streaming/constants.ts`).
 * @property PROVIDER_SERVICE_URL - Optional on-demand provider resolve service
 *   base URL; unset disables lazy-refresh without failing the deploy.
 * @property PROVIDER_SERVICE_SECRET - Optional Bearer secret sent to
 *   `PROVIDER_SERVICE_URL` when resolving episode sources.
 * @property PROVIDER_SERVICE_TIMEOUT_MS - Optional timeout in milliseconds for
 *   `PROVIDER_SERVICE_URL` resolve requests; defaults to `12_000` in the client.
 * @property PROXY_POOL_URLS - Optional comma/newline-separated proxy URLs for
 *   rotating scraper proxies.
 * @property PROXY_POOL_FILE - Optional path to a proxy list file, one proxy
 *   per line.
 * @property TRACE_MOE_API_KEY - Optional trace.moe API key for higher quotas.
 * @property TRACE_MOE_BASE_URL - trace.moe API base URL; defaults to
 *   `'https://api.trace.moe'`.
 * @property ANIMETRACE_BASE_URL - AnimeTrace API base URL; defaults to
 *   `'https://api.animetrace.com'`.
 * @property IMAGE_SEARCH_LLM_API_KEY - Optional OpenAI-compatible Vision LLM
 *   API key for fallback image identification.
 * @property IMAGE_SEARCH_LLM_BASE_URL - Vision LLM API base URL; defaults to
 *   `'https://generativelanguage.googleapis.com/v1beta/openai'`.
 * @property IMAGE_SEARCH_LLM_MODEL - Vision LLM model identifier; defaults to
 *   `'gemini-3.5-flash-lite'`.
 * @property IMAGE_SEARCH_ANIMETRACE_ENABLED - Opt-in AnimeTrace layer for the
 *   `auto` image search cascade; defaults to `false`.
 * @property IMAGE_SEARCH_BUDGET_MS - End-to-end image search budget in
 *   milliseconds (1000-30000); defaults to `5000`.
 * @property IMAGE_SEARCH_SCENE_ENABLED - Own scene-index layer (S21) in the
 *   episode-screenshot slot of the `auto` cascade; defaults to `false`.
 * @property IMAGE_SEARCH_TRACE_MOE_ENABLED - trace.moe layer in the `auto`
 *   cascade; defaults to `true` (production behavior unchanged).
 * @property SCENE_CROWD_ENABLED - Crowd scene indexing (S29) master switch;
 *   defaults to `false`. Active only together with `SCENE_CROWD_SECRET`.
 * @property SCENE_CROWD_SECRET - HMAC/IP-hash secret of the contribution
 *   tokens (>= 32 chars); the feature is off while unset.
 * @property SCENE_PILOT_DIR - Dev-only: where the scene-hash lab probe stores
 *   uploaded frames; defaults to `~/anidev-scene-top100`.
 */
export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),

    DATABASE_URL: z.url({ protocol: /^(postgres|postgresql)$/ }),
    REDIS_URL: z.url({ protocol: /^(redis|rediss)$/ }),

    SENTRY_DSN: optionalUrl,
    PUBLIC_SENTRY_DSN: optionalUrl,

    APP_BASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    LOG_LEVEL: z
      .enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal'])
      .optional(),

    GOOGLE_CLIENT_ID: optionalSecret,
    GOOGLE_CLIENT_SECRET: optionalSecret,
    DISCORD_CLIENT_ID: optionalSecret,
    DISCORD_CLIENT_SECRET: optionalSecret,
    TWITCH_CLIENT_ID: optionalSecret,
    TWITCH_CLIENT_SECRET: optionalSecret,
    GITHUB_CLIENT_ID: optionalSecret,
    GITHUB_CLIENT_SECRET: optionalSecret,

    SMTP_URL: optionalSmtpUrl,
    EMAIL_FROM: optionalSecret,

    MAL_CLIENT_ID: optionalSecret,

    S3_ENDPOINT: optionalUrl,
    S3_REGION: withDefault('auto'),
    S3_BUCKET: optionalSecret,
    S3_ACCESS_KEY_ID: optionalSecret,
    S3_SECRET_ACCESS_KEY: optionalSecret,
    S3_PUBLIC_URL: optionalUrl,
    S3_FORCE_PATH_STYLE: optionalBoolean(true),

    MEDIA_CACHE_DIR: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .string()
        .refine((value) => isAbsolute(value), 'Must be an absolute path')
        .optional()
    ),
    MEDIA_CACHE_BUDGET_MB: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.coerce.number().int().positive().optional()
    ),

    STREAM_SIGNING_SECRET: optionalSecret,
    MIRURO_SEAL_KEY: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .string()
        .regex(/^[0-9a-fA-F]{32}$/, 'Must be 32 hex chars (16 bytes)')
        .default(DEFAULT_MIRURO_SEAL_KEY)
    ),
    PROVIDER_SERVICE_URL: optionalUrl,
    PROVIDER_SERVICE_SECRET: optionalSecret,
    PROVIDER_SERVICE_TIMEOUT_MS: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.coerce.number().int().positive().optional()
    ),

    PROXY_POOL_URLS: optionalSecret,
    PROXY_POOL_FILE: optionalSecret,
    TRACE_MOE_API_KEY: optionalSecret,
    TRACE_MOE_BASE_URL: withDefault('https://api.trace.moe'),
    ANIMETRACE_BASE_URL: withDefault('https://api.animetrace.com'),
    IMAGE_SEARCH_LLM_API_KEY: optionalSecret,
    IMAGE_SEARCH_LLM_BASE_URL: withDefault(
      'https://generativelanguage.googleapis.com/v1beta/openai'
    ),
    IMAGE_SEARCH_LLM_MODEL: withDefault('gemini-3.5-flash-lite'),
    IMAGE_SEARCH_ANIMETRACE_ENABLED: optionalBoolean(false),
    IMAGE_SEARCH_BUDGET_MS: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.coerce.number().int().min(1_000).max(30_000).default(5_000)
    ),
    IMAGE_SEARCH_SCENE_ENABLED: optionalBoolean(false),
    IMAGE_SEARCH_TRACE_MOE_ENABLED: optionalBoolean(true),
    SCENE_CROWD_ENABLED: optionalBoolean(false),
    SCENE_CROWD_SECRET: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().min(32).optional()
    ),
    SCENE_PILOT_DIR: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().optional()
    ),
  })
  .superRefine((values, context) => {
    for (const [first, second] of PAIRED_KEYS) {
      if (Boolean(values[first]) === Boolean(values[second])) continue
      context.addIssue({
        code: 'custom',
        message: `Set both ${first} and ${second}, or neither`,
        path: [first],
      })
    }
  })
  .refine(
    (values) =>
      new Set(STORAGE_KEYS.map((key) => Boolean(values[key]))).size === 1,
    {
      message: `Set all of ${STORAGE_KEYS.join(', ')}, or none`,
      path: ['S3_ENDPOINT'],
    }
  )
