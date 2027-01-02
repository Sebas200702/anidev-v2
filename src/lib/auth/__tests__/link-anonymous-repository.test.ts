/**
 * Unit tests for the anonymous to account data move: every table with a user
 * foreign key is covered, conflicts resolve to the newest `updatedAt`, and
 * everything runs in one transaction. `db` is stubbed and the SQL is rendered.
 *
 * @module lib/auth/__tests__/link-anonymous-repository
 */
import { getTableConfig, PgDialect, type PgTable } from 'drizzle-orm/pg-core'
import { getTableName, is, Table } from 'drizzle-orm'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { user } from '@db/schemas/auth-schema'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const tx = vi.hoisted(() => ({ execute: vi.fn() }))
const dbMock = vi.hoisted(() => ({ transaction: vi.fn() }))
vi.mock('@db/client', () => ({ db: dbMock }))

const { moveAllUserData } = await import('@lib/auth/link-anonymous/repository')

const dialect = new PgDialect()
const allStatements = (): Array<{ sql: string; params: unknown[] }> =>
  tx.execute.mock.calls.map(([chunk]) =>
    dialect.sqlToQuery(chunk as Parameters<PgDialect['sqlToQuery']>[0])
  )
/** The moves only: the first statement is the source-user guard. */
const statements = () => allStatements().slice(1)
const sqlText = () =>
  statements()
    .map((s) => s.sql.replace(/"/g, '').replace(/\s+/g, ' ').toLowerCase())
    .join('\n')

/** Auth tables that Better Auth owns and removes with the anonymous user. */
const PLUGIN_OWNED = new Set(['session', 'account'])
/** Ten-minute sign-in codes: whoever approves one is already on an account. */
const SHORT_LIVED = new Set(['device_code'])
/** Editor audit columns: an anonymous account can never act on an article. */
const NOT_OWNERSHIP = new Set([
  'news_article.approved_by',
  'news_article_event.actor_id',
])

const modules = import.meta.glob('/src/lib/db/schemas/*.ts', { eager: true })
const tablesWithUserFk = (): string[] => {
  const names = new Set<string>()
  for (const mod of Object.values(modules)) {
    for (const value of Object.values(mod as Record<string, unknown>)) {
      if (!is(value, Table)) continue
      const config = getTableConfig(value as PgTable)
      const references = config.foreignKeys.some((fk) => {
        const { foreignTable, columns } = fk.reference()
        const column = `${getTableName(value)}.${columns[0].name}`
        return foreignTable === user && !NOT_OWNERSHIP.has(column)
      })
      const name = getTableName(value)
      if (references && !PLUGIN_OWNED.has(name) && !SHORT_LIVED.has(name))
        names.add(name)
    }
  }
  return [...names].sort()
}

beforeEach(() => {
  vi.resetAllMocks()
  tx.execute
    .mockResolvedValue(undefined)
    .mockResolvedValueOnce({ rows: [{ is_anonymous: true }] })
  dbMock.transaction.mockImplementation((cb) => cb(tx))
})

describe('moveAllUserData', () => {
  it('discovers the user-owned tables from the schema', () => {
    expect(tablesWithUserFk()).toEqual(
      expect.arrayContaining(['user_anime_list', 'watch_progress', 'playlist'])
    )
  })

  it('re-parents every table that references user, and nothing else', async () => {
    await moveAllUserData('anon-1', 'new-1')

    const moved = statements()
      .map((s) =>
        s.sql
          .replace(/"/g, '')
          .toLowerCase()
          .match(/update (\w+) set (user_id|owner_id)/)
      )
      .filter((m): m is RegExpMatchArray => m !== null)
      .map((m) => m[1])
    expect([...new Set(moved)].sort()).toEqual(tablesWithUserFk())
  })

  it('locks the source user and moves nothing unless it is anonymous', async () => {
    tx.execute
      .mockReset()
      .mockResolvedValueOnce({ rows: [{ is_anonymous: false }] })

    await expect(moveAllUserData('real-1', 'new-1')).resolves.toBe(false)

    expect(tx.execute).toHaveBeenCalledTimes(1)
    const [guard] = allStatements()
    expect(guard.sql.replace(/"/g, '').toLowerCase()).toMatch(
      /select is_anonymous from user where id = \$1 for update/
    )
    expect(guard.params).toEqual(['real-1'])
  })

  it('moves nothing when the source user row does not exist', async () => {
    tx.execute.mockReset().mockResolvedValueOnce({ rows: [] })
    await expect(moveAllUserData('ghost', 'new-1')).resolves.toBe(false)
    expect(tx.execute).toHaveBeenCalledTimes(1)
  })

  it('reports true after moving an anonymous source user', async () => {
    await expect(moveAllUserData('anon-1', 'new-1')).resolves.toBe(true)
  })

  it('runs every statement in a single transaction with both ids bound', async () => {
    await moveAllUserData('anon-1', 'new-1')

    expect(dbMock.transaction).toHaveBeenCalledTimes(1)
    for (const { sql, params } of statements()) {
      expect(params, sql).toContain('anon-1')
    }
    expect(sqlText()).not.toContain('anon-1')
  })

  it('propagates a failure so the transaction rolls back', async () => {
    tx.execute
      .mockReset()
      .mockResolvedValueOnce({ rows: [{ is_anonymous: true }] })
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('boom'))

    await expect(moveAllUserData('anon-1', 'new-1')).rejects.toThrow('boom')
    expect(dbMock.transaction).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['user_anime_list', 'anime_id'],
    ['watch_progress', 'episode_id'],
    ['manga_progress', 'manga_id'],
  ])('%s: newest updated_at wins a key conflict on %s', async (table, key) => {
    await moveAllUserData('anon-1', 'new-1')
    const text = sqlText()

    // Anonymous row newer: the account's older row is dropped.
    expect(text).toMatch(
      new RegExp(
        `delete from ${table} \\w+ using ${table} \\w+ where .*\\.user_id = \\$\\d+ and .*\\.user_id = \\$\\d+ and .*\\.${key} = .*\\.${key} and .*\\.updated_at > .*\\.updated_at`
      )
    )
    // Otherwise the anonymous duplicate is dropped.
    expect(text).toMatch(
      new RegExp(
        `delete from ${table} \\w+ using ${table} \\w+ where [^\\n]*\\.${key} = `
      )
    )
  })

  it('user_queue: the single row of the newest owner survives', async () => {
    await moveAllUserData('anon-1', 'new-1')
    expect(sqlText()).toMatch(
      /delete from user_queue \w+ using user_queue \w+ where [^\n]*\.updated_at > /
    )
  })

  it('playlist_like: drops duplicate likes and corrects the denormalized count', async () => {
    await moveAllUserData('anon-1', 'new-1')
    const text = sqlText()
    expect(text).toContain('delete from playlist_like')
    expect(text).toMatch(/update playlist set like_count = /)
  })

  it('party_member: keeps the account membership when both are in a room', async () => {
    await moveAllUserData('anon-1', 'new-1')
    expect(sqlText()).toMatch(
      /delete from party_member \w+ using party_member \w+ where [^\n]*room_id/
    )
  })

  it('profile: keeps the account profile and moves the anonymous one otherwise', async () => {
    await moveAllUserData('anon-1', 'new-1')
    expect(sqlText()).toMatch(/delete from profile [^\n]*exists/)
  })

  it('moves with plain UPDATE so updated_at is never rewritten', async () => {
    await moveAllUserData('anon-1', 'new-1')
    for (const line of sqlText().split('\n')) {
      if (line.startsWith('update ') && /set user_id/.test(line)) {
        expect(line).not.toContain('updated_at')
      }
    }
  })
})
