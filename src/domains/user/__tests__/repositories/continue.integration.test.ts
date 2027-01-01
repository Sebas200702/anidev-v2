/**
 * Continue list and manga progress against a real Postgres.
 *
 * @module domains/user/__tests__/repositories/continue.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Seeds its own throwaway anime, manga and user
 * (high ids) and removes them in `afterAll`; deleting the user must cascade to
 * both progress tables.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('continue repositories', () => {
  const stamp = Date.now() % 1_000_000
  const userId = `continue-${stamp}`
  const A1 = 8_000_000 + stamp
  const A2 = A1 + 1
  const A3 = A1 + 2
  const M1 = A1 + 3
  const M2 = A1 + 4
  const A4 = A1 + 5
  const M3 = A1 + 6
  let db: (typeof import('@db/client'))['db']
  let continueRepository: (typeof import('@user/repositories/continue'))['continueRepository']
  let mangaProgressRepository: (typeof import('@user/repositories/manga-progress'))['mangaProgressRepository']
  let ep: Record<string, number> = {}

  const at = (minutesAgo: number) => new Date(Date.now() - minutesAgo * 60_000)

  beforeAll(async () => {
    await import('dotenv/config')
    db = (await import('@db/client')).db
    continueRepository = (await import('@user/repositories/continue'))
      .continueRepository
    mangaProgressRepository = (
      await import('@user/repositories/manga-progress')
    ).mangaProgressRepository
    const { user } = await import('@db/schemas/auth-schema')
    const { anime } = await import('@db/schemas/anime')
    const { episode } = await import('@db/schemas/episode')
    const { manga } = await import('@db/schemas/manga')
    const { watchProgress } = await import('@db/schemas/user-media')

    await db.insert(user).values({
      id: userId,
      name: 'Continue',
      email: `${userId}@example.test`,
    })
    await db.insert(anime).values([
      { malId: A1, title: 'Anime One' },
      { malId: A2, title: 'Anime Two' },
      { malId: A3, title: 'Anime Three' },
      { malId: A4, title: 'Anime Adult', rating: 'Rx - Hentai' },
    ])
    await db.insert(manga).values([
      { malId: M1, title: 'Manga One' },
      { malId: M2, title: 'Manga Two' },
      { malId: M3, title: 'Manga Adult', isAdult: true },
    ])
    const eps = await db
      .insert(episode)
      .values([
        { animeId: A1, number: 1, title: 'A1E1' },
        { animeId: A1, number: 2, title: 'A1E2' },
        { animeId: A2, number: 1, title: 'A2E1' },
        { animeId: A2, number: 2, title: 'A2E2' },
        { animeId: A3, number: 1, title: 'A3E1' },
        { animeId: A4, number: 1, title: 'A4E1' },
      ])
      .returning({ id: episode.id, title: episode.title })
    ep = Object.fromEntries(eps.map((row) => [row.title, row.id]))

    const row = (
      animeId: number,
      title: string,
      number: number,
      progressSeconds: number,
      durationSeconds: number | null,
      minutesAgo: number,
      completed = false
    ) => ({
      userId,
      animeId,
      episodeId: ep[title] as number,
      episodeNumber: number,
      progressSeconds,
      durationSeconds,
      completed,
      watchedAt: at(minutesAgo),
      updatedAt: at(minutesAgo),
    })
    await db.insert(watchProgress).values([
      // A1: older ep 1 is done, latest ep 2 is in progress -> A1 listed at ep 2.
      row(A1, 'A1E1', 1, 1400, 1440, 50, true),
      row(A1, 'A1E2', 2, 300, 1440, 10),
      // A2: latest ep 2 is past 95 % -> A2 leaves the list (older ep 1 is not shown).
      row(A2, 'A2E1', 1, 100, 1440, 60),
      row(A2, 'A2E2', 2, 1400, 1440, 20),
      // A3: unknown duration, still listed.
      row(A3, 'A3E1', 1, 50, null, 30),
      // A4: adult, in progress and newest -> hidden by the parental floor.
      row(A4, 'A4E1', 1, 50, 1440, 1),
    ])
  })

  afterAll(async () => {
    if (!enabled) return
    const { inArray, eq } = await import('drizzle-orm')
    const { user } = await import('@db/schemas/auth-schema')
    const { anime } = await import('@db/schemas/anime')
    const { manga } = await import('@db/schemas/manga')
    await db.delete(user).where(eq(user.id, userId))
    await db.delete(anime).where(inArray(anime.malId, [A1, A2, A3, A4]))
    await db.delete(manga).where(inArray(manga.malId, [M1, M2, M3]))
  })

  it('lists the latest unfinished episode per anime, newest first', async () => {
    const rows = await continueRepository.findAnime(userId, 20)
    expect(rows.map((r) => [r.animeId, r.episodeNumber])).toEqual([
      [A1, 2],
      [A3, 1],
    ])
    expect(rows[0]).toMatchObject({
      title: 'Anime One',
      episodeTitle: 'A1E2',
      progressSeconds: 300,
      durationSeconds: 1440,
    })
  })

  it('keeps a removed title off the list until it has newer progress', async () => {
    const { watchProgress } = await import('@db/schemas/user-media')
    const { and, eq } = await import('drizzle-orm')
    const listed = async () =>
      (await continueRepository.findAnime(userId, 20)).map((r) => r.animeId)
    expect(await listed()).toContain(A1)

    await continueRepository.dismiss(userId, 'anime', A1)
    await continueRepository.dismiss(userId, 'anime', A1)
    expect(await listed()).not.toContain(A1)
    expect(await continueRepository.findDismissed(userId)).toEqual([
      { kind: 'anime', mediaId: A1, dismissedAt: expect.any(Date) },
    ])

    await db
      .update(watchProgress)
      .set({ updatedAt: new Date(Date.now() + 1000) })
      .where(
        and(eq(watchProgress.userId, userId), eq(watchProgress.animeId, A1))
      )
    expect(await listed()).toContain(A1)
  })

  it('restores the removal there was before, or none', async () => {
    const older = new Date('2020-01-01T00:00:00.000Z')
    const of = async () =>
      (await continueRepository.findDismissed(userId)).find(
        (row) => row.mediaId === A3
      )?.dismissedAt
    const listed = async () =>
      (await continueRepository.findAnime(userId, 20)).map((r) => r.animeId)

    expect(await continueRepository.dismiss(userId, 'anime', A3)).toBeNull()
    await continueRepository.restore(userId, 'anime', A3, null)
    expect(await of()).toBeUndefined()
    expect(await listed()).toContain(A3)

    await continueRepository.restore(userId, 'anime', A3, older)
    expect(await continueRepository.dismiss(userId, 'anime', A3)).toEqual(older)
    await continueRepository.restore(userId, 'anime', A3, older)
    expect(await of()).toEqual(older)
    expect(await listed()).toContain(A3)
    await continueRepository.restore(userId, 'anime', A3, null)
  })

  it('removes a manga the same way', async () => {
    await mangaProgressRepository.upsert(userId, {
      mangaId: M2,
      source: 'mangadex',
      chapterId: '5',
      chapterNumber: 5,
      page: 1,
      pageCount: 9,
    })
    const [first] = await continueRepository.findManga(userId, 20)
    if (!first) throw new Error('no manga listed')
    await continueRepository.dismiss(userId, 'manga', first.mangaId)
    const rows = await continueRepository.findManga(userId, 20)
    expect(rows.map((r) => r.mangaId)).not.toContain(first.mangaId)
  })

  it('hides adult titles with the filter on, keeps their rows, lists them again with it off', async () => {
    await mangaProgressRepository.upsert(userId, {
      mangaId: M3,
      source: 'mangadex',
      chapterId: '1',
      chapterNumber: 1,
      page: 0,
      pageCount: 10,
    })
    const hidden = {
      anime: await continueRepository.findAnime(userId, 20),
      manga: await continueRepository.findManga(userId, 20),
    }
    expect(hidden.anime.map((r) => r.animeId)).not.toContain(A4)
    expect(hidden.manga.map((r) => r.mangaId)).not.toContain(M3)

    const { and, eq } = await import('drizzle-orm')
    const { mangaProgress } = await import('@db/schemas/manga-progress')
    const { watchProgress } = await import('@db/schemas/user-media')
    expect(
      await db
        .select()
        .from(watchProgress)
        .where(
          and(eq(watchProgress.userId, userId), eq(watchProgress.animeId, A4))
        )
    ).toHaveLength(1)
    expect(
      await db
        .select()
        .from(mangaProgress)
        .where(
          and(eq(mangaProgress.userId, userId), eq(mangaProgress.mangaId, M3))
        )
    ).toHaveLength(1)

    const shown = {
      anime: await continueRepository.findAnime(userId, 20, true),
      manga: await continueRepository.findManga(userId, 20, true),
    }
    expect(shown.anime.map((r) => r.animeId)).toContain(A4)
    expect(shown.manga.map((r) => r.mangaId)).toContain(M3)
  })

  it('caps the anime rows', async () => {
    expect(await continueRepository.findAnime(userId, 1)).toHaveLength(1)
  })

  it('answers nothing for a user with no progress', async () => {
    expect(await continueRepository.findAnime('nobody', 20)).toEqual([])
    expect(await continueRepository.findManga('nobody', 20)).toEqual([])
  })

  it('upserts one manga row per user and manga, and hides a finished chapter', async () => {
    await mangaProgressRepository.upsert(userId, {
      mangaId: M1,
      source: 'mangadex',
      chapterId: '10',
      chapterNumber: 10,
      page: 2,
      pageCount: 20,
    })
    await mangaProgressRepository.upsert(userId, {
      mangaId: M1,
      source: 'mangadex',
      chapterId: '11',
      chapterNumber: 11.5,
      page: 4,
      pageCount: 22,
    })
    await mangaProgressRepository.upsert(userId, {
      mangaId: M2,
      source: 'mangadex',
      chapterId: 'n3',
      chapterNumber: null,
      page: 8,
      pageCount: 9,
    })
    const rows = await continueRepository.findManga(userId, 20)
    // M2 reached its last page (8 of 9 pages, 0-based) so only M1 remains.
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      mangaId: M1,
      title: 'Manga One',
      chapterId: '11',
      chapterNumber: 11.5,
      page: 4,
      pageCount: 22,
    })
  })

  it('keeps a chapter whose page count is unknown', async () => {
    await mangaProgressRepository.upsert(userId, {
      mangaId: M2,
      source: 'mangadex',
      chapterId: '3',
      chapterNumber: 3,
      page: 5,
      pageCount: 0,
    })
    const rows = await continueRepository.findManga(userId, 20)
    expect(rows.map((r) => r.mangaId).sort()).toEqual([M1, M2].sort())
  })

  it('answers MANGA_NOT_FOUND for an unknown manga', async () => {
    await expect(
      mangaProgressRepository.upsert(userId, {
        mangaId: 2_000_000_000,
        source: 's',
        chapterId: '1',
        chapterNumber: 1,
        page: 0,
        pageCount: 1,
      })
    ).rejects.toMatchObject({ code: 'MANGA_NOT_FOUND' })
  })

  it('cascades when the user is deleted', async () => {
    const { eq } = await import('drizzle-orm')
    const { user } = await import('@db/schemas/auth-schema')
    const { mangaProgress } = await import('@db/schemas/manga-progress')
    const { watchProgress } = await import('@db/schemas/user-media')
    await db.delete(user).where(eq(user.id, userId))
    expect(
      await db
        .select()
        .from(mangaProgress)
        .where(eq(mangaProgress.userId, userId))
    ).toEqual([])
    expect(
      await db
        .select()
        .from(watchProgress)
        .where(eq(watchProgress.userId, userId))
    ).toEqual([])
  })
})

describe.skipIf(!enabled)('continue list after a finished episode', () => {
  const stamp = (Date.now() + 7) % 1_000_000
  const userId = `continue-next-${stamp}`
  const base = 8_100_000 + stamp
  const [FULL, NINETY_FIVE, LAST, OPEN] = [base, base + 1, base + 2, base + 3]
  const ids = [FULL, NINETY_FIVE, LAST, OPEN]
  let db: (typeof import('@db/client'))['db']
  let continueRepository: (typeof import('@user/repositories/continue'))['continueRepository']
  let ep: Record<string, number> = {}

  beforeAll(async () => {
    await import('dotenv/config')
    db = (await import('@db/client')).db
    continueRepository = (await import('@user/repositories/continue'))
      .continueRepository
    const { user } = await import('@db/schemas/auth-schema')
    const { anime } = await import('@db/schemas/anime')
    const { episode } = await import('@db/schemas/episode')
    const { watchProgress } = await import('@db/schemas/user-media')
    await db.insert(user).values({
      id: userId,
      name: 'Continue next',
      email: `${userId}@example.test`,
    })
    await db
      .insert(anime)
      .values(ids.map((malId) => ({ malId, title: `A${malId}` })))
    const eps = await db
      .insert(episode)
      .values([
        ...[FULL, NINETY_FIVE, OPEN].flatMap((animeId) =>
          [1, 2].map((number) => ({
            animeId,
            number,
            title: `${animeId}E${number}`,
          }))
        ),
        { animeId: LAST, number: 1, title: `${LAST}E1` },
      ])
      .returning({ id: episode.id, title: episode.title })
    ep = Object.fromEntries(eps.map((row) => [row.title, row.id]))
    const row = (animeId: number, progress: number, minutesAgo: number) => ({
      userId,
      animeId,
      episodeId: ep[`${animeId}E1`] as number,
      episodeNumber: 1,
      progressSeconds: progress,
      durationSeconds: 1440,
      watchedAt: new Date(Date.now() - minutesAgo * 60_000),
      updatedAt: new Date(Date.now() - minutesAgo * 60_000),
    })
    await db
      .insert(watchProgress)
      .values([
        row(FULL, 1440, 1),
        row(NINETY_FIVE, 1368, 2),
        row(LAST, 1440, 3),
        row(OPEN, 300, 4),
      ])
  })

  afterAll(async () => {
    if (!enabled) return
    const { inArray, eq } = await import('drizzle-orm')
    const { user } = await import('@db/schemas/auth-schema')
    const { anime } = await import('@db/schemas/anime')
    await db.delete(user).where(eq(user.id, userId))
    await db.delete(anime).where(inArray(anime.malId, ids))
  })

  it('returns the next episode of a finished one (100 % and 95 %), drops the last episode, keeps an unfinished one', async () => {
    const rows = await continueRepository.findAnime(userId, 20)
    expect(
      rows.map((r) => [r.animeId, r.finished, r.nextEpisodeNumber])
    ).toEqual([
      [FULL, true, 2],
      [NINETY_FIVE, true, 2],
      [OPEN, false, 2], // joined but ignored by the mapper
    ])
    expect(rows[0]).toMatchObject({ nextEpisodeId: ep[`${FULL}E2`] })
    expect(rows[2]).toMatchObject({
      episodeNumber: 1,
      progressSeconds: 300,
    })
    expect(rows.map((r) => r.animeId)).not.toContain(LAST)
  })
})

describe.skipIf(!enabled)('continue list after a finished chapter', () => {
  const stamp = (Date.now() + 13) % 1_000_000
  const userId = `continue-chapter-${stamp}`
  const base = 8_200_000 + stamp
  const [FULL, NINETY_FIVE, BELOW, LAST, NUMBERED, CATALOG] = [
    0, 1, 2, 3, 4, 5,
  ].map((n) => base + n)
  const ids = [FULL, NINETY_FIVE, BELOW, LAST, NUMBERED, CATALOG]
  let db: (typeof import('@db/client'))['db']
  let continueRepository: (typeof import('@user/repositories/continue'))['continueRepository']
  let chapter: Record<string, number> = {}

  beforeAll(async () => {
    await import('dotenv/config')
    db = (await import('@db/client')).db
    continueRepository = (await import('@user/repositories/continue'))
      .continueRepository
    const { user } = await import('@db/schemas/auth-schema')
    const { manga } = await import('@db/schemas/manga')
    const { mangaChapter, mangaChapterSource } =
      await import('@db/schemas/manga-chapter')
    const { mangaProgress } = await import('@db/schemas/manga-progress')
    await db.insert(user).values({
      id: userId,
      name: 'Continue chapter',
      email: `${userId}@example.test`,
    })
    await db
      .insert(manga)
      .values(ids.map((malId) => ({ malId, title: `M${malId}` })))
    const key = (mangaId: number, language: string, number: string) =>
      `${mangaId}:${language}:${number}`
    const defs: [number, string, string, boolean][] = [
      // FULL: ch 2 has no source (skipped); the es ch 2 must not be picked.
      [FULL, 'en', '1', true],
      [FULL, 'en', '2', false],
      [FULL, 'en', '3', true],
      [FULL, 'es', '2', true],
      [NINETY_FIVE, 'en', '1', true],
      [NINETY_FIVE, 'en', '2', true],
      [BELOW, 'en', '1', true],
      [BELOW, 'en', '2', true],
      [NINETY_FIVE, 'en', '3.1', true],
      [LAST, 'en', '1', true],
      [CATALOG, 'en', '1', true],
      [NUMBERED, 'en', '5', true],
      [NUMBERED, 'en', '6', true],
    ]
    const rows = await db
      .insert(mangaChapter)
      .values(
        defs.map(([mangaId, language, number]) => ({
          mangaId,
          language,
          number,
        }))
      )
      .returning({
        id: mangaChapter.id,
        mangaId: mangaChapter.mangaId,
        language: mangaChapter.language,
        number: mangaChapter.number,
      })
    chapter = Object.fromEntries(
      rows.map((r) => [
        key(r.mangaId, r.language, String(Number(r.number))),
        r.id,
      ])
    )
    await db.insert(mangaChapterSource).values(
      defs.flatMap(([mangaId, language, number, sourced]) =>
        sourced
          ? [
              {
                chapterId: chapter[key(mangaId, language, number)] as number,
                provider: 'test',
                ref: `r${mangaId}${language}${number}`,
              },
            ]
          : []
      )
    )
    const progress = (
      mangaId: number,
      chapterId: string,
      page: number,
      pageCount: number,
      minutesAgo: number
    ) => ({
      userId,
      mangaId,
      source: 'api',
      chapterId,
      chapterNumber: 1,
      page,
      pageCount,
      updatedAt: new Date(Date.now() - minutesAgo * 60_000),
    })
    await db
      .insert(mangaProgress)
      .values([
        progress(FULL, String(chapter[key(FULL, 'en', '1')]), 19, 20, 1),
        progress(
          NINETY_FIVE,
          String(chapter[key(NINETY_FIVE, 'en', '1')]),
          18,
          20,
          2
        ),
        progress(BELOW, String(chapter[key(BELOW, 'en', '1')]), 93, 100, 3),
        progress(LAST, String(chapter[key(LAST, 'en', '1')]), 19, 20, 4),
        progress(NUMBERED, 'n5', 19, 20, 5),
        progress(CATALOG, String(chapter[key(CATALOG, 'en', '1')]), 19, 20, 6),
      ])
    const { mangaChapterInfo } = await import('@db/schemas/manga-chapter-info')
    const catalog = (mangaId: number, last: number) =>
      Array.from({ length: last }, (_, at) => ({
        mangaId,
        number: String(at + 1),
      }))
    // NINETY_FIVE has 3 in parts (3.1), so only 4 is missing.
    await db
      .insert(mangaChapterInfo)
      .values([
        ...catalog(NINETY_FIVE, 4),
        ...catalog(LAST, 1),
        ...catalog(CATALOG, 2),
      ])
  })

  afterAll(async () => {
    if (!enabled) return
    const { inArray, eq } = await import('drizzle-orm')
    const { user } = await import('@db/schemas/auth-schema')
    const { manga } = await import('@db/schemas/manga')
    await db.delete(user).where(eq(user.id, userId))
    await db.delete(manga).where(inArray(manga.malId, ids))
  })

  it('offers the next sourced chapter of the same language (100 % and 95 %), the chapters with no source, keeps an unfinished one, drops the last and numbered ones', async () => {
    const rows = await continueRepository.findManga(userId, 20)
    expect(
      rows.map((r) => [
        r.mangaId,
        r.finished,
        r.nextChapterId,
        r.nextChapterNumber,
        r.nextMissingNumber,
      ])
    ).toEqual([
      [FULL, true, chapter[`${FULL}:en:3`], 3, 2], // no catalog: the gap
      [NINETY_FIVE, true, chapter[`${NINETY_FIVE}:en:2`], 2, 4],
      [BELOW, false, chapter[`${BELOW}:en:2`], 2, null], // joined, ignored by the mapper
      [CATALOG, true, null, null, 2],
    ])
    expect(rows[2]).toMatchObject({ page: 93, pageCount: 100 })
  })
})
