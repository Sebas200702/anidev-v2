import { sql } from 'drizzle-orm'
import { db } from '../../src/lib/db/client'
import { IMAGE_HASH_VERSION, toSignedInt64 } from '../../src/lib/image-hash'
import type { Done } from './types'

export const WRITE_CHUNK = 200

/** Upserts a chunk of results in one statement. */
export const write = async (done: Done[]) => {
  const values = sql.join(
    done.map(({ row, result }) => {
      const ok = result.ok
      return sql`(${row.id}::int, ${row.animeId}::int, ${row.src}::text,
        ${ok ? 'ok' : 'failed'}::text,
        ${ok ? null : result.error.slice(0, 120)}::text,
        ${ok ? result.sha256 : null}::text,
        ${ok ? toSignedInt64(result.phash).toString() : null}::bigint,
        ${ok ? toSignedInt64(result.dhash).toString() : null}::bigint,
        ${ok ? result.size : null}::int)`
    }),
    sql`, `
  )
  await db.execute(sql`
    INSERT INTO anime_media_hash
      (media_id, anime_id, src, status, error, sha256, phash, dhash,
       byte_size, hash_version, hashed_at)
    SELECT v.*, ${IMAGE_HASH_VERSION}::smallint, now()
    FROM (VALUES ${values}) AS v(media_id, anime_id, src, status, error,
      sha256, phash, dhash, byte_size)
    ON CONFLICT (media_id) DO UPDATE SET
      anime_id = EXCLUDED.anime_id, src = EXCLUDED.src,
      status = EXCLUDED.status, error = EXCLUDED.error,
      sha256 = EXCLUDED.sha256, phash = EXCLUDED.phash,
      dhash = EXCLUDED.dhash, byte_size = EXCLUDED.byte_size,
      hash_version = EXCLUDED.hash_version, hashed_at = EXCLUDED.hashed_at`)
}

/** Writes results in chunks, retrying each chunk once. */
export const writeAll = async (done: Done[]) => {
  for (let i = 0; i < done.length; i += WRITE_CHUNK) {
    const chunk = done.slice(i, i + WRITE_CHUNK)
    try {
      await write(chunk)
    } catch {
      await write(chunk)
    }
  }
}

/** Hosts with their own dedicated run; `--other-hosts` means "none of these". */
export const MAJOR_HOSTS = [
  'image.tmdb.org',
  'artworks.thetvdb.com',
  'cdn.myanimelist.net',
  's4.anilist.co',
  'media.kitsu.app',
]

/** Which `src` hostnames to process: exact matches and/or all minor hosts. */
export interface HostSelection {
  hosts: string[]
  otherHosts: boolean
}

const hostList = (hosts: string[]) =>
  sql.join(
    hosts.map((h) => sql`${h.toLowerCase()}`),
    sql`, `
  )

const hostFilter = ({ hosts, otherHosts }: HostSelection) => {
  const host = sql`lower(substring(m.src from '^https?://([^/:?#]+)'))`
  const parts = [
    hosts.length ? sql`${host} IN (${hostList(hosts)})` : null,
    otherHosts
      ? sql`(${host} IS NULL OR ${host} NOT IN (${hostList(MAJOR_HOSTS)}))`
      : null,
  ].filter((p) => p !== null)
  return parts.length ? sql`AND (${sql.join(parts, sql` OR `)})` : sql``
}

/**
 * Builds the "pending rows" predicate plus the media type, host and adult
 * filters (`includeAdult` drops the default `NOT is_adult` restriction).
 */
export const pendingFilter = (
  types: string[],
  retryFailed: boolean,
  selection: HostSelection = { hosts: [], otherHosts: false },
  includeAdult = false
) => ({
  adultFilter: includeAdult ? sql`` : sql`AND NOT a.is_adult`,
  hostFilter: hostFilter(selection),
  typeFilter: types.length
    ? sql`AND m.media_type IN (${sql.join(
        types.map((t) => sql`${t}`),
        sql`, `
      )})`
    : sql``,
  pending: sql`(h.media_id IS NULL OR h.src <> m.src
           OR h.hash_version < ${IMAGE_HASH_VERSION}
           ${retryFailed ? sql`OR h.status = 'failed'` : sql``})`,
})

type Filter = ReturnType<typeof pendingFilter>

export const countPending = async (f: Filter) => {
  const [{ total }] = (
    await db.execute<{ total: string }>(sql`
    SELECT count(*) AS total FROM anime_media m
    JOIN anime a ON a.mal_id = m.anime_id ${f.adultFilter}
    LEFT JOIN anime_media_hash h ON h.media_id = m.id
    WHERE ${f.pending} ${f.typeFilter} ${f.hostFilter}`)
  ).rows
  return total
}

export const selectBatch = async (f: Filter, cursor: number, take: number) => {
  const { rows } = await db.execute<{
    id: number
    anime_id: number
    src: string
  }>(sql`
    SELECT m.id, m.anime_id, m.src FROM anime_media m
    JOIN anime a ON a.mal_id = m.anime_id ${f.adultFilter}
    LEFT JOIN anime_media_hash h ON h.media_id = m.id
    WHERE m.id > ${cursor}
      AND ${f.pending} ${f.typeFilter} ${f.hostFilter}
    ORDER BY m.id LIMIT ${take}`)
  return rows
}
