/**
 * Rows of the news integration specs. Ids stay far above the catalog's.
 */
import { db } from '@db/client'
import {
  anime,
  character,
  manga,
  music,
  newsArticle,
  newsArticleEvent,
  newsSignal,
  newsStory,
  newsStoryEntity,
  producer,
  staff,
} from '@db/schemas'
import { inArray } from 'drizzle-orm'

const BASE = 1_990_000_000
export const SAFE = BASE + 1
export const ADULT = BASE + 2
const ids = [SAFE, ADULT]
const stories: number[] = []

export const seedCatalog = async () => {
  await db.insert(anime).values([
    { malId: SAFE, title: 'News safe' },
    { malId: ADULT, title: 'News adult', rating: 'Rx - Hentai' },
  ])
  await db.insert(manga).values({ malId: SAFE, title: 'News manga' })
  await db.insert(character).values({ malId: SAFE, name: 'News character' })
  await db.insert(staff).values({ malId: SAFE, name: 'News staff' })
  await db.insert(producer).values({ malId: SAFE })
  await db.insert(music).values({ id: SAFE, type: 'OP' })
}

export const addStory = async (
  links: (typeof newsStoryEntity.$inferInsert)[] | [] = []
) => {
  const [story] = await db
    .insert(newsStory)
    .values({ type: 'trailer' })
    .returning()
  stories.push(story.id)
  if (links.length > 0) {
    await db
      .insert(newsStoryEntity)
      .values(links.map((link) => ({ ...link, storyId: story.id })))
  }
  return story.id
}

export const addSignal = (
  storyId: number,
  url: string,
  facts = {},
  sourceName = 'Anime Corner'
) =>
  db.insert(newsSignal).values({
    storyId,
    url,
    sourceId: 'animecorner',
    sourceName,
    title: 'Source title',
    facts,
  })

export const addArticle = async (
  storyId: number,
  values: Partial<typeof newsArticle.$inferInsert> = {}
) => {
  const at = new Date('2026-12-20T10:00:00Z')
  const [article] = await db
    .insert(newsArticle)
    .values({
      storyId,
      status: 'published',
      slug: 'news-it',
      title: 'News IT',
      standfirst: 'Standfirst',
      body: [{ type: 'paragraph', text: 'Text' }],
      composedBy: 'person',
      publishedAt: at,
      approvedAt: at,
      approvedVia: 'person',
      language: 'qa',
      ...values,
    })
    .returning()
  return article
}

export const removeRows = async () => {
  if (stories.length > 0) {
    const articles = db
      .select({ id: newsArticle.id })
      .from(newsArticle)
      .where(inArray(newsArticle.storyId, stories))
    await db
      .delete(newsArticleEvent)
      .where(inArray(newsArticleEvent.articleId, articles))
    await db.delete(newsArticle).where(inArray(newsArticle.storyId, stories))
    await db.delete(newsSignal).where(inArray(newsSignal.storyId, stories))
    await db.delete(newsStory).where(inArray(newsStory.id, stories))
  }
  await db.delete(anime).where(inArray(anime.malId, ids))
  await db.delete(manga).where(inArray(manga.malId, ids))
  await db.delete(character).where(inArray(character.malId, ids))
  await db.delete(staff).where(inArray(staff.malId, ids))
  await db.delete(producer).where(inArray(producer.malId, ids))
  await db.delete(music).where(inArray(music.id, ids))
}
