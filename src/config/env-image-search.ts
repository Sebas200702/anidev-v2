/**
 * @module config/env-image-search
 *
 * Zod shape of the image search, trace.moe/AnimeTrace and scene-index
 * environment variables, merged into `envSchema` (`@config/env-schema`).
 *
 *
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
import { z } from 'zod'
import {
  optionalBoolean,
  optionalSecret,
  withDefault,
} from '@config/env-fields'

export const imageSearchEnvShape = {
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
}
