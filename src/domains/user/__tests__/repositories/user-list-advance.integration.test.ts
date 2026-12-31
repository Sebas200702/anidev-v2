/**
 * `advanceFromProgress` against a real Postgres.
 *
 * @module domains/user/__tests__/repositories/user-list-advance.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Needs the e2e seed: it uses the first seeded anime
 * and a throwaway user removed in `afterAll`.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('userListRepository.advanceFromProgress', () => {
  let repo: (typeof import('@user/repositories/user-list'))['userListRepository']
  let db: (typeof import('@db/client'))['db']
  let tables: {
    user: (typeof import('@db/schemas/auth-schema'))['user']
    list: (typeof import('@db/schemas/user-media'))['userAnimeList']
  }
  let animeId = 0
  const userId = `advance-${Date.now()}`

  const stored = async () => {
    const { eq } = await import('drizzle-orm')
    const [row] = await db
      .select()
      .from(tables.list)
      .where(eq(tables.list.userId, userId))
    return row
  }
  const reset = async (status?: string, episodesWatched?: number) => {
    const { eq } = await import('drizzle-orm')
    await db.delete(tables.list).where(eq(tables.list.userId, userId))
    if (status)
      await db
        .insert(tables.list)
        .values({ userId, animeId, status, episodesWatched })
  }

  beforeAll(async () => {
    await import('dotenv/config')
    repo = (await import('@user/repositories/user-list')).userListRepository
    db = (await import('@db/client')).db
    const { user } = await import('@db/schemas/auth-schema')
    const { anime } = await import('@db/schemas/anime')
    const { userAnimeList } = await import('@db/schemas/user-media')
    tables = { user, list: userAnimeList }
    const [first] = await db.select({ id: anime.malId }).from(anime).limit(1)
    animeId = first?.id ?? 0
    await db.insert(user).values({
      id: userId,
      name: 'Advance',
      email: `${userId}@example.test`,
    })
  })

  afterAll(async () => {
    if (!enabled) return
    const { eq } = await import('drizzle-orm')
    await db.delete(tables.user).where(eq(tables.user.id, userId))
  })

  it('inserts a missing title as watching, or completed on the last episode', async () => {
    await reset()
    await repo.advanceFromProgress(userId, animeId, 2, 12)
    expect(await stored()).toMatchObject({
      status: 'watching',
      episodesWatched: 2,
    })
    await reset()
    await repo.advanceFromProgress(userId, animeId, 12, 12)
    expect(await stored()).toMatchObject({ status: 'completed' })
  })

  it('never lowers the episodes already counted', async () => {
    await reset('watching', 5)
    await repo.advanceFromProgress(userId, animeId, 3, 12)
    expect(await stored()).toMatchObject({ episodesWatched: 5 })
  })

  it('moves planned and on hold titles to watching, and caps at the total', async () => {
    await reset('plan_to_watch')
    await repo.advanceFromProgress(userId, animeId, 1, null)
    expect(await stored()).toMatchObject({ status: 'watching' })
    await reset('on_hold', 1)
    await repo.advanceFromProgress(userId, animeId, 20, 12)
    expect(await stored()).toMatchObject({
      status: 'completed',
      episodesWatched: 12,
    })
  })

  it.each(['completed', 'dropped'])('never changes a %s title', async (s) => {
    await reset(s, 4)
    await repo.advanceFromProgress(userId, animeId, 9, 12)
    expect(await stored()).toMatchObject({ status: s, episodesWatched: 4 })
  })
})
