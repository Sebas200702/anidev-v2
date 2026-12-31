/**
 * Guest progress import (`import-local`) against a real Postgres.
 *
 * @module domains/user/__tests__/services/import-local.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`); needs every migration applied. Checks the
 * newer-wins `ON CONFLICT ... WHERE` for episodes and manga, that older
 * uploads never overwrite, that unknown catalog entries are skipped and that
 * no list row is created as a side effect.
 *
 * Run locally against a throwaway database:
 * `RUN_DB_TESTS=1 DATABASE_URL=... bunx vitest run import-local.integration`
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

const OLD = '2024-01-01T00:00:00.000Z'
const MID = '2024-06-01T00:00:00.000Z'
const NEW = '2025-01-01T00:00:00.000Z'

describe.skipIf(!enabled)('importLocalService (real database)', () => {
  const stamp = Date.now()
  const base = 700_000_000 + (stamp % 100_000_000)
  const userId = `import-local-${stamp}`
  const animeId = base + 1
  const mangaIds = [base + 1, base + 2]

  let db: (typeof import('@db/client'))['db']
  let sql: (typeof import('drizzle-orm'))['sql']
  let service: (typeof import('@user/services/import-local'))['importLocalService']

  const rows = async <T extends Record<string, unknown>>(
    query: ReturnType<typeof sql>
  ): Promise<T[]> => (await db.execute<T>(query)).rows as unknown as T[]

  const episodeBody = (number: number, seconds: number, at: string) => ({
    animeId,
    episodeNumber: number,
    seconds,
    duration: 1400,
    updatedAt: new Date(at),
  })
  const mangaBody = (
    mangaId: number,
    page: number,
    at: string,
    extra: Record<string, unknown> = {}
  ) => ({
    mangaId,
    source: 'src',
    chapterId: `c${page}`,
    chapterNumber: 1,
    page,
    pageCount: 30,
    updatedAt: new Date(at),
    ...extra,
  })

  beforeAll(async () => {
    await import('dotenv/config')
    db = (await import('@db/client')).db
    sql = (await import('drizzle-orm')).sql
    service = (await import('@user/services/import-local')).importLocalService
    await db.execute(
      sql`insert into "user" (id, name, email, email_verified, is_anonymous)
        values (${userId}, ${userId}, ${`${userId}@example.test`}, false, true)`
    )
    await db.execute(
      sql`insert into anime (mal_id, title) values (${animeId}, 'import anime')`
    )
    for (const number of [1, 2, 3]) {
      await db.execute(
        sql`insert into episode (anime_id, title, number) values (${animeId}, ${`ep ${number}`}, ${number})`
      )
    }
    for (const id of mangaIds) {
      await db.execute(
        sql`insert into manga (mal_id, title) values (${id}, ${`manga ${id}`})`
      )
    }
  })

  afterAll(async () => {
    if (!db) return
    await db.execute(sql`delete from "user" where id = ${userId}`)
    await db.execute(sql`delete from anime where mal_id = ${animeId}`)
    await db.execute(
      sql`delete from manga where mal_id in (${sql.join(
        mangaIds.map((id) => sql`${id}`),
        sql`,`
      )})`
    )
  })

  const progress = () =>
    rows<{ episode_number: number; progress_seconds: number; at: string }>(
      sql`select episode_number, progress_seconds, updated_at::text as at
        from watch_progress where user_id = ${userId} order by episode_number`
    )
  const manga = () =>
    rows<{ manga_id: number; page: number; at: string }>(
      sql`select manga_id, page, updated_at::text as at
        from manga_progress where user_id = ${userId} order by manga_id`
    )

  it('inserts rows keeping the original updatedAt and creates no list entry', async () => {
    const result = await service.importLocal(userId, {
      episodes: [episodeBody(1, 100, MID), episodeBody(2, 200, MID)],
      manga: [mangaBody(mangaIds[0], 5, MID)],
    })
    expect(result).toEqual({ episodes: 2, manga: 1 })
    const [first] = await progress()
    expect(new Date(first.at).toISOString()).toBe(MID)
    expect(
      (await manga()).map((r) => [
        r.manga_id,
        r.page,
        new Date(r.at).toISOString(),
      ])
    ).toEqual([[mangaIds[0], 5, MID]])
    expect(
      (
        await rows<{ n: number }>(
          sql`select count(*)::int as n from user_anime_list where user_id = ${userId}`
        )
      )[0].n
    ).toBe(0)
  })

  it('a newer upload overwrites, an older one never does', async () => {
    const result = await service.importLocal(userId, {
      episodes: [episodeBody(1, 900, NEW), episodeBody(2, 5, OLD)],
      manga: [mangaBody(mangaIds[0], 50, NEW), mangaBody(mangaIds[1], 7, OLD)],
    })
    // episode 2 is older (skipped by the WHERE), manga[1] is new to the user
    expect(result).toEqual({ episodes: 1, manga: 2 })
    expect(
      (await progress()).map((r) => [r.episode_number, r.progress_seconds])
    ).toEqual([
      [1, 900],
      [2, 200],
    ])
    expect((await manga()).map((r) => [r.manga_id, r.page])).toEqual([
      [mangaIds[0], 50],
      [mangaIds[1], 7],
    ])

    const older = await service.importLocal(userId, {
      episodes: [episodeBody(1, 1, OLD)],
      manga: [mangaBody(mangaIds[0], 1, OLD)],
    })
    expect(older).toEqual({ episodes: 0, manga: 0 })
    expect((await progress())[0].progress_seconds).toBe(900)
    expect((await manga())[0].page).toBe(50)
  })

  it('skips entries the catalog does not know and manga without source or chapter', async () => {
    const result = await service.importLocal(userId, {
      episodes: [
        { ...episodeBody(3, 30, MID), animeId: animeId + 100_000 },
        episodeBody(99, 30, MID),
      ],
      manga: [
        mangaBody(base + 999, 1, MID),
        mangaBody(mangaIds[1], 9, NEW, { source: undefined }),
      ],
    })
    expect(result).toEqual({ episodes: 0, manga: 0 })
    expect((await manga())[1].page).toBe(7)
  })
})
