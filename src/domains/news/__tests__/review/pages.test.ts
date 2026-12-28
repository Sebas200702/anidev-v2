import { beforeEach, describe, expect, it, vi } from 'vitest'

const env = vi.hoisted(() => ({
  NEWS_EDITOR_IDS: 'ed-1' as string | undefined,
}))
const repo = vi.hoisted(() => ({
  listDraftIds: vi.fn(),
  listThinIds: vi.fn(),
  listPublished: vi.fn(),
}))
const view = vi.hoisted(() => ({ selected: vi.fn(), row: vi.fn() }))
vi.mock('@config/env', () => ({ env }))
vi.mock('@news/repositories/news-review', () => ({
  newsReviewRepository: repo,
}))
vi.mock('@news/services/review-pages/selected', () => ({
  loadSelected: view.selected,
}))
vi.mock('@news/services/review-pages/history', () => ({
  loadHistory: async () => [],
  decisionLine: async () => null,
}))
vi.mock('@news/services/review-pages/rows', () => ({ loadRow: view.row }))

const { reviewPageService } = await import('@news/services/review-pages')

const locals = (user: object | null) => ({ user }) as unknown as App.Locals
const editor = locals({ id: 'ed-1' })
const reads = [...Object.values(repo), ...Object.values(view)]
const published = [{ id: 9 }, { id: 8 }]

beforeEach(() => {
  env.NEWS_EDITOR_IDS = 'ed-1'
  vi.clearAllMocks()
  repo.listDraftIds.mockResolvedValue([7, 6])
  repo.listThinIds.mockResolvedValue([])
  repo.listPublished.mockResolvedValue(published)
  view.row.mockImplementation(async (id) => ({ id, urgency: 0 }))
  view.selected.mockImplementation(async (id) => ({
    id,
    status: id > 7 ? 'published' : 'draft',
  }))
})

describe.each([
  ['the list', {}],
  ['an article', { id: '7' }],
])('who may see %s', (_, asked) => {
  it.each([
    ['signed out', null],
    ['anonymous', { id: 'ed-1', isAnonymous: true }],
    ['ordinary', { id: 'user-9' }],
  ])('reads nothing for %s', async (_, user) => {
    expect(await reviewPageService.page(locals(user), asked)).toBeNull()
    for (const read of reads) expect(read).not.toHaveBeenCalled()
  })

  it('reads nothing when there is no editor', async () => {
    env.NEWS_EDITOR_IDS = ''
    expect(await reviewPageService.page(editor, asked)).toBeNull()
    for (const read of reads) expect(read).not.toHaveBeenCalled()
  })
})

describe('review page', () => {
  it('lists what waits and selects the newest', async () => {
    expect(await reviewPageService.page(editor)).toMatchObject({
      tab: 'waiting',
      counts: { waiting: 2, published: 2 },
      rows: [{ id: 7 }, { id: 6 }],
      selected: { id: 7 },
      isChosen: false,
    })
  })

  it('lists the ready ones first, then details, then alerts', async () => {
    const urgency = { 7: 2, 6: 0, 5: 1, 4: 0 } as Record<number, number>
    repo.listDraftIds.mockResolvedValue([7, 6, 5, 4])
    view.row.mockImplementation(async (id) => ({ id, urgency: urgency[id] }))

    const page = await reviewPageService.page(editor)
    expect(page?.rows.map(({ id }) => id)).toEqual([6, 4, 5, 7])
    expect(page?.selected).toMatchObject({ id: 6 })
  })

  it('keeps stories without facts apart, uncounted', async () => {
    repo.listThinIds.mockResolvedValue([5])

    expect(await reviewPageService.page(editor)).toMatchObject({
      counts: { waiting: 2 },
      rows: [{ id: 7 }, { id: 6 }],
      thin: [{ id: 5 }],
    })
  })

  it('takes the tab from the query', async () => {
    const page = await reviewPageService.page(editor, { tab: 'published' })

    expect(page).toMatchObject({ tab: 'published', selected: { id: 9 } })
    expect(view.row).toHaveBeenCalledWith(9, published[0])
  })

  it('takes the tab from the article the URL names', async () => {
    const page = await reviewPageService.page(editor, { id: '8' })

    expect(page).toMatchObject({
      tab: 'published',
      selected: { id: 8 },
      isChosen: true,
    })
  })

  it('selects nothing when nothing waits', async () => {
    repo.listDraftIds.mockResolvedValue([])

    expect(await reviewPageService.page(editor)).toMatchObject({
      rows: [],
      selected: null,
    })
  })

  it('is not found for an article that does not exist', async () => {
    view.selected.mockResolvedValue(null)

    expect(await reviewPageService.page(editor, { id: '5' })).toBeNull()
  })

  it.each(['abc', '0', '-1', '1.5', '99999999999', ''])(
    'is not found for the id %j',
    async (id) => {
      expect(await reviewPageService.page(editor, { id })).toBeNull()
      expect(view.selected).not.toHaveBeenCalled()
    }
  )
})
