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
import { pickAiEnv } from '@config/env-ai'
import { envSchema } from '@config/env-schema'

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
  // Baked at build time by Vite (not present in the runtime container env);
  // `import.meta.env` is undefined when run outside Vite (scripts).
  PUBLIC_SENTRY_DSN: import.meta.env?.PUBLIC_SENTRY_DSN,
  APP_BASE_URL: process.env.APP_BASE_URL,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
  LOG_LEVEL: process.env.LOG_LEVEL,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  DISCORD_CLIENT_ID: process.env.DISCORD_CLIENT_ID,
  DISCORD_CLIENT_SECRET: process.env.DISCORD_CLIENT_SECRET,
  TWITCH_CLIENT_ID: process.env.TWITCH_CLIENT_ID,
  TWITCH_CLIENT_SECRET: process.env.TWITCH_CLIENT_SECRET,
  GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID,
  GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET,
  SMTP_URL: process.env.SMTP_URL,
  EMAIL_FROM: process.env.EMAIL_FROM,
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
  SCENE_PILOT_DIR: process.env.SCENE_PILOT_DIR,
  ...pickAiEnv(process.env),
})
