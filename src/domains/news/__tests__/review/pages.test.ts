import { beforeEach, describe, expect, it, vi } from 'vitest'

const env = vi.hoisted(() => ({
  NEWS_EDITOR_IDS: 'ed-1' as string | undefined,
}))
const repo = vi.hoisted(() => ({
  readArticle: vi.fn(),
  listArticles: vi.fn(),
  listWaiting: vi.fn(),
}))
const view = vi.hoisted(() => ({ edit: vi.fn(), preview: vi.fn() }))
vi.mock('@config/env', () => ({ env }))
vi.mock('@news/repositories/news-review', () => ({
  newsReviewRepository: repo,
}))
vi.mock('@news/services/review-pages/edit', () => ({
  loadEditView: view.edit,
}))
vi.mock('@news/services/review-pages/preview', () => ({
  loadPreview: view.preview,
}))

const { reviewPageService } = await import('@news/services/review-pages')

const locals = (user: object | null) => ({ user }) as unknown as App.Locals
const pages = [
  ['queue', (who: App.Locals) => reviewPageService.queue(who)],
  ['review', (who: App.Locals) => reviewPageService.article(who, '7')],
  ['preview', (who: App.Locals) => reviewPageService.preview(who, '7')],
] as const

const reads = [...Object.values(repo), ...Object.values(view)]

beforeEach(() => {
  env.NEWS_EDITOR_IDS = 'ed-1'
  vi.clearAllMocks()
  repo.listArticles.mockResolvedValue([])
  repo.listWaiting.mockResolvedValue([])
  view.edit.mockResolvedValue({})
  view.preview.mockResolvedValue({})
})

describe.each(pages)('%s page', (_, load) => {
  it.each([
    ['signed out', null],
    ['anonymous', { id: 'ed-1', isAnonymous: true }],
    ['ordinary', { id: 'user-9' }],
  ])('reads nothing for %s', async (_, user) => {
    expect(await load(locals(user))).toBeNull()
    for (const read of reads) expect(read).not.toHaveBeenCalled()
  })

  it('reads nothing when the list is empty', async () => {
    env.NEWS_EDITOR_IDS = ''
    expect(await load(locals({ id: 'ed-1' }))).toBeNull()
    for (const read of reads) expect(read).not.toHaveBeenCalled()
  })

  it('serves an editor', async () => {
    expect(await load(locals({ id: 'ed-1' }))).not.toBeNull()
  })
})

describe('article id', () => {
  it.each(['abc', '0', '-1', '1.5', '99999999999', undefined])(
    'is not found for %j',
    async (id) => {
      const who = locals({ id: 'ed-1' })
      expect(await reviewPageService.article(who, id)).toBeNull()
      expect(view.edit).not.toHaveBeenCalled()
    }
  )
})
