/**
 * Parental `safe` floor of the music queries.
 *
 * @module domains/music/repositories/safe-music/filter
 */
import { music } from '@db/schemas/music'
import { sql, type SQL } from 'drizzle-orm'

/**
 * Keeps a theme unless **every** anime it belongs to is adult.
 *
 * @remarks
 * A theme shared with at least one non-adult (or unrated) anime stays visible;
 * a theme with no anime link at all is not an adult theme either. Reads the
 * stored `music.is_safe` flag, which database triggers keep equal to that rule
 * (`music_safe_value`, migration `0033`) whenever a link, an anime's rating or
 * genres change.
 */
export const safeMusicFilter = (): SQL => sql`${music.isSafe}`
