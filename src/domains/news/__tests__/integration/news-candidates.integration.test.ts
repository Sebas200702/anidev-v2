/**
 * Stories the scraper could not link, and the order they are written in, on a
 * real Postgres and Dragonfly.
 */
import {
  anime,
  animeStaff,
  manga,
  mangaStaff,
  newsSignal,
  newsStoryEntity,
  staff,
} from '@db/schemas'
import { eq, inArray } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { answer, facts } from './composer-fakes'
import { load } from './composer-setup'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: process.env.DATABASE_URL,
    REDIS_URL: process.env.REDIS_URL,
    APP_BASE_URL: 'http://127.0.0.1:4321',
  },
}))
vi.mock('@ai/agents/news-writer/agent', () => ({ writeNewsArticle: vi.fn() }))
vi.mock('@ai/agents/news-checker', () => ({
  checkNewsArticle: async () => ({ ok: false }),
}))

const BASE = 1_990_000_100
const [TV, NOVEL, COMIC, OTHER, WRITER] = [1, 2, 3, 4, 5].map((n) => BASE + n)
const ids = [TV, NOVEL, COMIC, OTHER]

const enabled = !!process.env.RUN_DB_TESTS
describe.skipIf(!enabled)('stories with candidates', () => {
  let m: Awaited<ReturnType<typeof load>>

  const clean = async () => {
    await m.s.removeRows()
    await m.db.delete(anime).where(inArray(anime.malId, ids))
    await m.db.delete(manga).where(inArray(manga.malId, ids))
    await m.db.delete(staff).where(eq(staff.malId, WRITER))
  }

  beforeAll(async () => {
    m = await load()
    await clean()
    const { db } = m
    await db.insert(staff).values({ malId: WRITER, name: 'Ukai, Yuushi' })
    await db.insert(anime).values([
      { malId: TV, title: 'Zz Death Game', type: 'TV' },
      { malId: OTHER, title: 'Zz Death Game', type: 'Movie' },
    ])
    await db.insert(manga).values([
      { malId: NOVEL, title: 'Zz Death Game', type: 'Light Novel' },
      { malId: COMIC, title: 'Zz Death Game', type: 'Manga' },
    ])
    await db
      .insert(animeStaff)
      .values({ animeId: TV, staffId: WRITER, role: 'Original Creator' })
    await db.insert(mangaStaff).values([
      { mangaId: NOVEL, staffId: WRITER, role: 'Story' },
      { mangaId: COMIC, staffId: WRITER, role: 'Story' },
    ])
  })
  afterAll(clean)

  const ending = {
    labelled: true,
    events: ['ending'],
    eventWork: 'Zz Death Game',
    about: ['lastVolume|11', 'publisher|Kadokawa'],
    dated: ['release|2027-01-07|Zz Death Game volume 11'],
  }
  const held = async (path: string, over: object) => {
    const id = await m.s.addStory()
    const url = `https://example.test/${path}`
    await m.s.addSignal(id, url, { ...ending, ...over })
    return id
  }
  const linksOf = (id: number) =>
    m.db.select().from(newsStoryEntity).where(eq(newsStoryEntity.storyId, id))

  it('links the novel when the news is of a novel', async () => {
    m.writer().mockReset().mockResolvedValue(answer('It ends'))
    const id = await held('novel', {
      eventMedium: 'light novel',
      candidates: [`anime:${TV}`, `manga:${COMIC}`, `manga:${NOVEL}`],
    })
    expect(await m.composeStory(id)).toMatchObject({ composedBy: 'model' })

    expect(await linksOf(id)).toMatchObject([
      {
        entityType: 'manga',
        entityId: NOVEL,
        isMain: true,
        confidence: expect.closeTo(0.85),
      },
    ])
    const [input] = m.writer().mock.calls[0]
    expect(input.facts[0].text).toBe(
      'The news: The light novel Zz Death Game ends with volume 11.'
    )
    expect(input.catalog.map(({ text }) => text)).toEqual([
      'Author of Zz Death Game: Yuushi Ukai.',
    ])
    const [draft] = await m.stored(id)
    expect(draft.doubts).toContainEqual({
      code: 'no-entry',
      detail:
        'Chosen among the candidates, to be confirmed: Zz Death Game (manga)',
    })
  })

  it('links one of a franchise that shares its author', async () => {
    const id = await held('franchise', {
      candidates: [`anime:${TV}`, `manga:${NOVEL}`],
    })
    await m.composeStory(id)
    expect(await linksOf(id)).toMatchObject([{ entityId: NOVEL }])
  })

  it('links nothing and says so when they are strangers', async () => {
    const id = await held('strangers', {
      candidates: [`anime:${OTHER}`, `manga:${NOVEL}`],
    })
    await m.composeStory(id)
    expect(await linksOf(id)).toEqual([])
    const [draft] = await m.stored(id)
    expect(draft.doubts).toEqual(
      expect.arrayContaining([
        {
          code: 'no-entry',
          detail: expect.stringContaining('Zz Death Game (Movie)'),
        },
      ])
    )
  })

  it('marks the draft of before when the facts change, and keeps its text', async () => {
    m.writer().mockReset().mockResolvedValue(answer('Zz Death Game before'))
    const id = await held('again', { about: [], eventPart: 'volume 11' })
    await m.composeStory(id)
    expect(await m.newsDraftRepository.pendingStoryIds(50)).not.toContain(id)

    await m.db
      .update(newsSignal)
      .set({ facts: { ...ending, reader: 2 } })
      .where(eq(newsSignal.storyId, id))
    expect(await m.newsDraftRepository.pendingStoryIds(50)).toContain(id)
    m.writer().mockResolvedValue(answer('Zz Death Game after'))
    await m.composeStory(id)

    const drafts = await m.stored(id)
    expect(drafts).toHaveLength(1)
    expect(drafts[0].title).toBe('Zz Death Game before')
    expect(drafts[0].doubts).toContainEqual({ code: 'facts-changed' })
    expect(m.writer()).toHaveBeenCalledTimes(1)
  })

  it('never asks again for a story without an event', async () => {
    const id = await m.s.addStory()
    const url = 'https://example.test/unreadable'
    await m.s.addSignal(id, url, { labelled: true })
    expect(await m.newsDraftRepository.pendingStoryIds(100)).not.toContain(id)
    expect(await m.composeStory(id)).toMatchObject({ reason: 'too-few-facts' })
    expect(await m.stored(id)).toEqual([])

    await m.db
      .update(newsSignal)
      .set({ facts: ending })
      .where(eq(newsSignal.storyId, id))
    expect(await m.newsDraftRepository.pendingStoryIds(100)).toContain(id)
  })

  it('takes the full articles first, each group newest first', async () => {
    const add = async (url: string, day: string, sourceId?: string) => {
      const id = await m.s.addStory()
      await m.s.addSignal(id, url, facts)
      const publishedAt = new Date(`2099-01-${day}T00:00:00Z`)
      await m.db
        .update(newsSignal)
        .set({ publishedAt, ...(sourceId && { sourceId }) })
        .where(eq(newsSignal.storyId, id))
      return id
    }
    const feedNew = await add('https://myanimelist.net/news/1', '09')
    const pageOld = await add('https://www.animecorner.me/a', '01')
    const pageNew = await add('https://animecorner.me/b', '02')
    const two = await add('https://myanimelist.net/news/2', '03', 'mal')
    await m.s.addSignal(two, 'https://other.test/2', facts)

    const mine = [feedNew, pageOld, pageNew, two]
    const found = await m.newsDraftRepository.pendingStoryIds(100, [
      'animecorner.me',
    ])
    expect(found.filter((id) => mine.includes(id))).toEqual([
      two,
      pageNew,
      pageOld,
      feedNew,
    ])
  })

  it('reads a page of a story without an event, after the others', async () => {
    const add = async (url: string, signalFacts: object) => {
      const id = await m.s.addStory()
      await m.s.addSignal(id, url, signalFacts)
      const publishedAt = new Date('2099-02-01T00:00:00Z')
      await m.db
        .update(newsSignal)
        .set({ publishedAt })
        .where(eq(newsSignal.storyId, id))
      return id
    }
    const told = await add('https://myanimelist.net/news/3', facts)
    const page = await add('https://animecorner.me/unread', { labelled: true })
    const feed = await add('https://myanimelist.net/news/4', {
      labelled: true,
    })
    const done = await add('https://animecorner.me/done', { labelled: true })
    await m.s.addArticle(done, { slug: `unread-${done}` })

    const old = await add('https://animecorner.me/old', { labelled: true })
    await m.db
      .update(newsSignal)
      .set({ publishedAt: new Date(Date.now() - 8 * 86_400_000) })
      .where(eq(newsSignal.storyId, old))

    const mine = [told, page, feed, done, old]
    const found = await m.newsDraftRepository.pendingStoryIds(100, [
      'animecorner.me',
    ])
    expect(found.filter((id) => mine.includes(id))).toEqual([told, page])
  })
})
