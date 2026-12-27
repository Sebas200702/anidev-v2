/**
 * The news tables hold their rules without app code. Deletes only its rows.
 */
import { randomUUID } from 'node:crypto'
import { sql, type SQL } from 'drizzle-orm'
import { afterAll, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', DATABASE_URL: process.env.DATABASE_URL },
}))

const enabled = !!process.env.RUN_DB_TESTS
const url = () => `https://example.test/${randomUUID()}`

const load = async () => ({
  ...(await import('@db/client')),
  ...(await import('./support')),
})

const violation = async (query: SQL) => {
  const { db } = await load()
  try {
    await db.execute(query)
  } catch (error) {
    return (error as { cause?: { constraint?: string } }).cause?.constraint
  }
  return 'accepted'
}

describe.skipIf(!enabled)('news constraints on Postgres', () => {
  afterAll(async () => (await load()).removeRows())

  it('fills the defaults of a bare scraper insert', async () => {
    const { db, addStory } = await load()
    const story = await addStory()
    const { rows } = await db.execute(sql`INSERT INTO news_signal
      (source_id, source_name, url, title, story_id)
      VALUES ('s', 'S', ${url()}, 't', ${story})
      RETURNING facts, created_at, published_at`)
    expect(rows[0]).toMatchObject({ facts: {}, published_at: null })
    expect(rows[0]?.created_at).toBeTruthy()
  })

  it('keeps one signal per URL and has no body column', async () => {
    const { db, addStory, addSignal } = await load()
    const story = await addStory()
    const link = url()
    await addSignal(story, link)
    await expect(addSignal(story, link)).rejects.toThrow()
    const { rows } = await db.execute(sql`SELECT column_name AS name
      FROM information_schema.columns WHERE table_name = 'news_signal'`)
    expect(rows.map((row) => row.name)).not.toContain('body')
  })

  it.each([
    ['news_signal_url_check', 'javascript:alert(1)', 't', '{}'],
    ['news_signal_title_check', 'https://a.test/1', 'x'.repeat(501), '{}'],
    ['news_signal_facts_check', 'https://a.test/2', 't', '[]'],
    [
      'news_signal_facts_check',
      'https://a.test/3',
      't',
      JSON.stringify({ body: 'x'.repeat(9000) }),
    ],
  ])('rejects a signal on %s', async (name, link, title, facts) => {
    const insert = sql`INSERT INTO news_signal
      (source_id, source_name, url, title, facts)
      VALUES ('s', 'S', ${link}, ${title}, ${facts}::jsonb)`
    expect(await violation(insert)).toBe(name)
  })

  it('rejects unknown types and out of range confidence', async () => {
    const story = await (await load()).addStory()
    expect(
      await violation(sql`INSERT INTO news_story (type) VALUES ('rumor')`)
    ).toBe('news_story_type_check')
    expect(
      await violation(sql`INSERT INTO news_story_entity
        VALUES (${story}, 'studio', 1, 1)`)
    ).toBe('news_story_entity_type_check')
    expect(
      await violation(sql`INSERT INTO news_story_entity
        VALUES (${story}, 'anime', 1, 1.5)`)
    ).toBe('news_story_entity_confidence_check')
  })

  it('allows one article per story and language, approved', async () => {
    const { addStory, addArticle } = await load()
    const story = await addStory()
    await addArticle(story, { status: 'draft', approvedAt: null })
    await expect(addArticle(story)).rejects.toThrow()
    await expect(addArticle(story, { language: 'qb' })).resolves.toBeTruthy()
    await expect(
      addArticle(story, { language: 'qc', approvedAt: null })
    ).rejects.toThrow()
    await expect(
      addArticle(story, { language: 'qd', approvedVia: null })
    ).rejects.toThrow()
  })

  it('refuses to delete a story that has an article', async () => {
    const { addStory, addArticle } = await load()
    const story = await addStory()
    await addArticle(story)
    expect(
      await violation(sql`DELETE FROM news_story WHERE id = ${story}`)
    ).toBe('news_article_story_id_news_story_id_fk')
  })
})
