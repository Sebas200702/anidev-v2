/**
 * The catalog lookup over the real search, its parental floor, and a link the
 * story did not have, on a real Postgres and Dragonfly.
 */
import {
  manga,
  mangaStaff,
  newsArticle,
  newsArticleEvent,
  newsStory,
  newsStoryEntity,
  staff,
} from '@db/schemas'
import { eq, inArray, sql } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: process.env.DATABASE_URL,
    REDIS_URL: process.env.REDIS_URL,
    APP_BASE_URL: 'http://127.0.0.1:4321',
  },
}))

const BASE = 1_980_000_200
const [AUTHOR, ADULT_AUTHOR, WORK, ADULT_WORK] = [1, 2, 3, 4].map(
  (n) => BASE + n
)

const enabled = !!process.env.RUN_DB_TESTS
describe.skipIf(!enabled)('the catalog lookup', () => {
  let db: typeof import('@db/client').db
  let story: number

  const clean = async () => {
    await db.delete(manga).where(inArray(manga.malId, [WORK, ADULT_WORK]))
    await db.delete(staff).where(inArray(staff.malId, [AUTHOR, ADULT_AUTHOR]))
    if (!story) return
    const articles = db
      .select({ id: newsArticle.id })
      .from(newsArticle)
      .where(eq(newsArticle.storyId, story))
    await db
      .delete(newsArticleEvent)
      .where(inArray(newsArticleEvent.articleId, articles))
    await db.delete(newsArticle).where(eq(newsArticle.storyId, story))
    await db.delete(newsStory).where(eq(newsStory.id, story))
  }

  beforeAll(async () => {
    db = (await import('@db/client')).db
    await clean()
    await db.insert(staff).values([
      {
        malId: AUTHOR,
        name: 'Zzkatou, Yuuji',
        dateOfBirth: new Date('1946-04-19'),
      },
      { malId: ADULT_AUTHOR, name: 'Zzura, Kenji' },
    ])
    await db.insert(manga).values([
      { malId: WORK, title: 'Zzz Strange Disease', type: 'Manga' },
      { malId: ADULT_WORK, title: 'Zzz Hidden', type: 'Manga', isAdult: true },
    ])
    await db.insert(mangaStaff).values([
      { mangaId: WORK, staffId: AUTHOR, role: 'Story' },
      { mangaId: ADULT_WORK, staffId: ADULT_AUTHOR, role: 'Story' },
    ])
    // The adult genre trigger owns the flag; set it for the seeded work.
    await db
      .update(manga)
      .set({ isAdult: true })
      .where(eq(manga.malId, ADULT_WORK))
  })
  afterAll(clean)

  const person = async (name: string) => {
    const { findSubject } = await import('@news/services/subject-lookup')
    const hints = { died: '2026-12-21', age: 80 }
    return findSubject({ name, kind: 'person', hints })
  }

  it('finds a whole name in either order and with its long vowels', async () => {
    expect(await person('Yuuji Zzkatou')).toEqual([
      {
        type: 'staff',
        id: AUTHOR,
        name: 'Zzkatou, Yuuji',
        year: 1946,
        match: 'sure',
      },
    ])
    expect((await person('Yūji Zzkatō')).map((m) => m.id)).toEqual([AUTHOR])
  })

  it('never takes a part of a name, nor a person only of adult works', async () => {
    expect(await person('Zzkatou')).toEqual([])
    expect(await person('Kenji Zzura')).toEqual([])
  })

  it('makes a found person the main link of a story that had none', async () => {
    const [row] = await db
      .insert(newsStory)
      .values({ type: 'obituary' })
      .returning({ id: newsStory.id })
    story = row.id
    const { newsDraftRepository } = await import(
      '@news/repositories/news-draft'
    )
    const entry = { type: 'staff' as const, id: AUTHOR }
    expect(await newsDraftRepository.linkMain(story, entry, true)).toBe(true)
    const links = await db
      .select()
      .from(newsStoryEntity)
      .where(eq(newsStoryEntity.storyId, story))
    expect(links).toMatchObject([{ entityId: AUTHOR, isMain: true }])
    expect(links[0].confidence).toBeCloseTo(0.9)
  })

  it('saves an editor choice the story never linked', async () => {
    await db.delete(newsStoryEntity).where(eq(newsStoryEntity.storyId, story))
    const [article] = await db
      .insert(newsArticle)
      .values({
        storyId: story,
        slug: 'lookup-it',
        title: 'T',
        standfirst: '',
        body: [{ type: 'paragraph', text: 'x' }],
        composedBy: 'template',
      })
      .returning({
        id: newsArticle.id,
        version: sql<string>`updated_at::text`,
      })
    const { newsReviewRepository } = await import(
      '@news/repositories/news-review'
    )
    const link = { entry: { type: 'manga' as const, id: WORK } }
    await newsReviewRepository.write({ ...article, link })
    expect(await newsReviewRepository.readLinks(story)).toEqual([
      { type: 'manga', id: WORK, confidence: 1, isMain: true },
    ])
  })
})
