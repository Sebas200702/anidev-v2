/**
 * Generates the system playlists (season, genre, artist, popular).
 *
 * Usage:
 *   bun scripts/generate-system-playlists.ts
 *
 * @remarks Idempotent: safe to run on a schedule (cron / Dokploy job).
 * Targets whatever `DATABASE_URL` points to, so run it against the local
 * database unless you mean to refresh the deployed one.
 */
import { systemPlaylistService } from '../src/domains/user/services/system-playlists'

const { upserted, skipped } = await systemPlaylistService.generateAll()
console.log(`system playlists: ${upserted} upserted, ${skipped} skipped`)
process.exit(0)
