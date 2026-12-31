/** No code changes or removes a row of the history. */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const WRITES =
  /\.(update|delete)\(\s*newsArticleEvent\b|(UPDATE|DELETE FROM)\s+news_article_event\b/

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.name === '__tests__') return []
    if (entry.isDirectory()) return sources(path)
    return path.endsWith('.ts') ? [path] : []
  })

describe('news_article_event', () => {
  it('is only ever inserted into', () => {
    const offending = [...sources('src'), ...sources('scripts')].filter(
      (path) => WRITES.test(readFileSync(path, 'utf8'))
    )
    expect(offending).toEqual([])
    // It reads every source file.
  }, 60_000)
})
