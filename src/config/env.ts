/**
 * @module config/env
 *
 * Validates and parses all server-side environment variables at module load
 * using a Zod schema. This is the single source of truth for runtime
 * configuration consumed by the database client, Redis cache, Better Auth,
 * logging, and Sentry integrations.
 *
 * @remarks
 * Parsing happens eagerly when this module is first imported; invalid or
 * missing required variables cause the process to fail fast with a
 * {@link ZodError}. Optional variables fall back to schema defaults or
 * `undefined`. Values are read from `process.env` so server-side secrets are
 * resolved at runtime (dev via Bun `.env` loading, Docker/CI via injected
 * environment) rather than being inlined at build time.
 *
 * @see {@link module:types/env.d} for TypeScript augmentations of `ImportMetaEnv`
 * @see {@link module:lib/db/client} for PostgreSQL connection usage
 * @see {@link module:lib/cache/client} for Redis/Dragonfly usage
 * @see {@link module:lib/auth/server} for Better Auth secret and base URL
 */
import { isAbsolute } from 'node:path'
import { z } from 'zod'
import {
  optionalSecret,
  optionalBoolean,
  optionalUrl,
  STORAGE_KEYS,
  withDefault,
} from '@config/env-fields'

/**
 * Zod schema defining required and optional environment variables.
 *
 * @remarks
 * Not exported; use the parsed {@link env} object instead. Kept internal to
 * prevent bypassing validation at import time.
 *
 * @property NODE_ENV - Runtime mode; defaults to `'development'`.
 * @property DATABASE_URL - PostgreSQL connection URL (must be valid URL).
 * @property REDIS_URL - Redis/Dragonfly connection URL (must be valid URL).
 * @property SENTRY_DSN - Optional Sentry/Rustrak DSN; monitoring no-ops when absent.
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
 */
/**
 * Miruro `PUBLIC_PROXY_OBF_KEY` verbatim from the watch SSR bootstrap env,
 * captured 2026-12-08 (`sidecar/app/unseal.py` in the scraper repo). Public
 * obfuscation material, not a secret — overridable through `MIRURO_SEAL_KEY`
 * when the scraper canary reports an upstream rotation.
 */
const DEFAULT_MIRURO_SEAL_KEY = 'a54d389c18527d9fd3e7f0643e27edbe'

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),

    DATABASE_URL: z.url({ protocol: /^(postgres|postgresql)$/ }),
    REDIS_URL: z.url({ protocol: /^(redis|rediss)$/ }),

    SENTRY_DSN: optionalUrl,

    APP_BASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    LOG_LEVEL: z
      .enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal'])
      .optional(),

    GOOGLE_CLIENT_ID: optionalSecret,
    GOOGLE_CLIENT_SECRET: optionalSecret,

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
  })
  .refine(
    ({ GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET }) =>
      Boolean(GOOGLE_CLIENT_ID) === Boolean(GOOGLE_CLIENT_SECRET),
    {
      message: 'Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither',
      path: ['GOOGLE_CLIENT_ID'],
    }
  )
  .refine(
    (values) =>
      new Set(STORAGE_KEYS.map((key) => Boolean(values[key]))).size === 1,
    {
      message: `Set all of ${STORAGE_KEYS.join(', ')}, or none`,
      path: ['S3_ENDPOINT'],
    }
  )

/**
 * Parsed and validated environment configuration for the running process.
 *
 * @returns A frozen-in-practice object matching {@link envSchema} output shape.
 * All required keys are present and type-narrowed after successful parse.
 *
 * @throws {import('zod').ZodError} When any required variable is missing,
 * empty where forbidden, fails URL validation, or `BETTER_AUTH_SECRET` is
 * shorter than 32 characters. The error includes per-field issue paths.
 *
 * @example
 * ```typescript
 * import { env } from '@config/env'
 *
 * // Safe to use after import — parse already succeeded
 * const dbUrl = env.DATABASE_URL
 * const isProd = env.NODE_ENV === 'production'
 * ```
 *
 * @see {@link module:config} for derived site config built from these values
 */
export const env = envSchema.parse({
  NODE_ENV: process.env.NODE_ENV,
  DATABASE_URL: process.env.DATABASE_URL,
  REDIS_URL: process.env.REDIS_URL,
  SENTRY_DSN: process.env.SENTRY_DSN,
  APP_BASE_URL: process.env.APP_BASE_URL,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
  LOG_LEVEL: process.env.LOG_LEVEL,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  MAL_CLIENT_ID: process.env.MAL_CLIENT_ID,
  S3_ENDPOINT: process.env.S3_ENDPOINT,
  S3_REGION: process.env.S3_REGION,
  S3_BUCKET: process.env.S3_BUCKET,
  S3_ACCESS_KEY_ID: process.env.S3_ACCESS_KEY_ID,
  S3_SECRET_ACCESS_KEY: process.env.S3_SECRET_ACCESS_KEY,
  S3_PUBLIC_URL: process.env.S3_PUBLIC_URL,
  S3_FORCE_PATH_STYLE: process.env.S3_FORCE_PATH_STYLE,
  MEDIA_CACHE_DIR: process.env.MEDIA_CACHE_DIR,
  MEDIA_CACHE_BUDGET_MB: process.env.MEDIA_CACHE_BUDGET_MB,
  STREAM_SIGNING_SECRET: process.env.STREAM_SIGNING_SECRET,
  MIRURO_SEAL_KEY: process.env.MIRURO_SEAL_KEY,
  PROVIDER_SERVICE_URL: process.env.PROVIDER_SERVICE_URL,
  PROVIDER_SERVICE_SECRET: process.env.PROVIDER_SERVICE_SECRET,
  PROVIDER_SERVICE_TIMEOUT_MS: process.env.PROVIDER_SERVICE_TIMEOUT_MS,
  PROXY_POOL_URLS: process.env.PROXY_POOL_URLS,
  PROXY_POOL_FILE: process.env.PROXY_POOL_FILE,
  TRACE_MOE_API_KEY: process.env.TRACE_MOE_API_KEY,
  TRACE_MOE_BASE_URL: process.env.TRACE_MOE_BASE_URL,
  ANIMETRACE_BASE_URL: process.env.ANIMETRACE_BASE_URL,
  IMAGE_SEARCH_LLM_API_KEY: process.env.IMAGE_SEARCH_LLM_API_KEY,
  IMAGE_SEARCH_LLM_BASE_URL: process.env.IMAGE_SEARCH_LLM_BASE_URL,
  IMAGE_SEARCH_LLM_MODEL: process.env.IMAGE_SEARCH_LLM_MODEL,
  IMAGE_SEARCH_ANIMETRACE_ENABLED: process.env.IMAGE_SEARCH_ANIMETRACE_ENABLED,
  IMAGE_SEARCH_BUDGET_MS: process.env.IMAGE_SEARCH_BUDGET_MS,
  IMAGE_SEARCH_SCENE_ENABLED: process.env.IMAGE_SEARCH_SCENE_ENABLED,
  IMAGE_SEARCH_TRACE_MOE_ENABLED: process.env.IMAGE_SEARCH_TRACE_MOE_ENABLED,
  SCENE_CROWD_ENABLED: process.env.SCENE_CROWD_ENABLED,
  SCENE_CROWD_SECRET: process.env.SCENE_CROWD_SECRET,
})
