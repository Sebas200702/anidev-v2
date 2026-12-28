import { describe, expect, it, vi } from 'vitest'
import { storable } from '@news/services/composer/short'
import type { NewsDraft } from '@news/types'

vi.mock('@news/services/composer/tries', () => ({
  noteShort: async () => false,
}))

const draft = (text: string) =>
  ({
    standfirst: '',
    body: [{ type: 'paragraph', text }],
    composedBy: 'template',
  }) as NewsDraft
const read = { sources: { pages: [] } } as never
const run = (text: string) =>
  storable({ mode: 'compose', previous: null, signals: [] }, read, draft(text))

describe('a template after the last failed reading', () => {
  it('is never a line that only names the outlets', async () => {
    expect(await run('Reported by MyAnimeList, Anime News Network.')).toBe(
      'too-few-facts'
    )
  })

  it('is stored when it tells something', async () => {
    const text = 'Emi Oka died on April 18. '.repeat(3)
    expect(await run(text)).toMatchObject({ composedBy: 'template' })
  })
})
