/**
 * @module config/env-news
 *
 * Zod shape of the news variables, merged into `envSchema`. All optional.
 *
 * @property NEWS_EDITOR_IDS - Comma separated account ids that may review and
 *   publish news. Unset or empty: nobody is an editor.
 * @property NEWS_AUTO_PUBLISH - Exactly `true`: an article without any doubt
 *   publishes itself (10 a day). Anything else: a person approves all.
 * @property CLOUDFLARE_ZONE_ID - Zone of the site, to purge edited news pages.
 * @property CLOUDFLARE_PURGE_TOKEN - API token with "Cache Purge" on that
 *   zone. Without both, a correction shows when the edge copy expires.
 * @property NEWS_WORKER_INTERVAL_MINUTES - Wait between composer worker
 *   rounds. Default 30, minimum 5.
 * @property NEWS_WORKER_LIMIT - Drafts per worker round. Default 5.
 */
import { optionalSecret } from '@config/env-fields'

export const newsEnvShape = {
  NEWS_EDITOR_IDS: optionalSecret,
  NEWS_AUTO_PUBLISH: optionalSecret,
  CLOUDFLARE_ZONE_ID: optionalSecret,
  CLOUDFLARE_PURGE_TOKEN: optionalSecret,
  NEWS_WORKER_INTERVAL_MINUTES: optionalSecret,
  NEWS_WORKER_LIMIT: optionalSecret,
}

/** The raw news variables of an environment, as `env.ts` parses them. */
export const pickNewsEnv = (source: Record<string, string | undefined>) =>
  Object.fromEntries(Object.keys(newsEnvShape).map((key) => [key, source[key]]))
