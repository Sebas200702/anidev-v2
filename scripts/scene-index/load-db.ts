/**
 * Loads the local scene index (episode files written by the indexer) into the
 * `scene_frame` table (S21): idempotent, incremental, with the T22 index-time
 * filter (flat frames, frames shared across anime) applied against the batch
 * and the rows already stored.
 *
 * Usage (repo root):
 *   DATABASE_URL=... bun scripts/scene-index/load-db.ts --data-dir <dir>
 *     [--db <postgres url>] [--batch-rows 300000] [--dry-run]
 *
 * It can run repeatedly while indexing continues: only finished episodes
 * (those with a sidecar) that are not yet in `scene_frame` are read; anime
 * missing from the `anime` table are reported and skipped.
 *
 * @module scripts/scene-index/load-db
 */
import { Client } from 'pg'
import { listEpisodes, readEpisode } from './load-episodes'
import {
  deleteFrames,
  insertFrames,
  knownAnimeIds,
  loadedEpisodes,
  storedColumns,
} from './load-db-sql'
import { batchEpisodes, filterBatch, planEpisodes } from './load-plan'

const flag = (name: string): string | undefined => {
  const at = process.argv.indexOf(`--${name}`)
  return at >= 0 ? process.argv[at + 1] : undefined
}

const main = async () => {
  const dataDir = flag('data-dir') ?? process.env.SCENE_PILOT_DIR
  const url = flag('db') ?? process.env.DATABASE_URL
  const dryRun = process.argv.includes('--dry-run')
  const batchRows = Number(flag('batch-rows') ?? 300_000)
  if (!dataDir) throw new Error('Pass --data-dir <dir> (or SCENE_PILOT_DIR)')
  if (!url) throw new Error('Pass --db <url> or set DATABASE_URL')

  const found = listEpisodes(dataDir)
  const c = new Client({ connectionString: url })
  await c.connect()
  try {
    const [loaded, known] = await Promise.all([
      loadedEpisodes(c),
      knownAnimeIds(c, [...new Set(found.map((e) => e.malId))]),
    ])
    const plan = planEpisodes(found, loaded, known)
    console.log(
      `episodes: ${found.length} finished, ${plan.alreadyLoaded} already loaded, ` +
        `${plan.pending.length} pending, ${plan.unknownAnime.length} anime not in catalog`
    )
    if (plan.unknownAnime.length > 0)
      console.log(`  skipped anime: ${plan.unknownAnime.join(', ')}`)
    if (dryRun) return

    const totals = { read: 0, flat: 0, shared: 0, deleted: 0, inserted: 0 }
    for (const batch of batchEpisodes(plan.pending, batchRows)) {
      const fresh = batch.flatMap(readEpisode)
      const existing = await storedColumns(c)
      const { keep, deleteIds, stats } = filterBatch(existing, fresh)
      await c.query('BEGIN')
      try {
        await deleteFrames(c, deleteIds)
        totals.inserted += await insertFrames(c, keep)
        await c.query('COMMIT')
      } catch (e) {
        await c.query('ROLLBACK')
        throw e
      }
      totals.read += stats.read
      totals.flat += stats.flat
      totals.shared += stats.shared
      totals.deleted += deleteIds.length
      console.log(
        `  batch ${batch.length} episodes: read ${stats.read}, flat ${stats.flat}, ` +
          `shared ${stats.shared}, stored rows now shared ${deleteIds.length}, kept ${stats.kept}`
      )
    }
    console.log(
      `done: read ${totals.read}, dropped flat ${totals.flat} / shared ${totals.shared}, ` +
        `deleted ${totals.deleted} stored, inserted ${totals.inserted}`
    )
  } finally {
    await c.end()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
