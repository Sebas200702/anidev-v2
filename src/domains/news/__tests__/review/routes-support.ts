/** Mocks, fixtures and the request helper of the review route specs. */
import { vi } from 'vitest'

export const env = { NEWS_EDITOR_IDS: 'ed-1' as string | undefined }
export const review = {
  save: vi.fn(),
  publish: vi.fn(),
  unpublish: vi.fn(),
  discard: vi.fn(),
  restore: vi.fn(),
  rewrite: vi.fn(),
  writeStory: vi.fn(),
  writeNext: vi.fn(),
}
export const limit = vi.fn()

export const content = {
  title: 'Title',
  standfirst: 'Standfirst',
  blocks: [{ type: 'paragraph', text: 'Text', from: 0 }],
  note: '',
  keepTrailer: true,
  entry: null,
  opening: null,
  inline: [],
  version: 'v1',
}

export const actors = {
  'signed out': null,
  anonymous: { id: 'ed-1', isAnonymous: true },
  ordinary: { id: 'user-9' },
  editor: { id: 'ed-1' },
}

export const call = (
  route: (context: never) => unknown,
  params: object,
  body: unknown,
  user: object | null
) => {
  const request = new Request('http://app.test/api/news/review', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  const rewrite = vi.fn(async () => new Response('404 page', { status: 404 }))
  const context = { params, request, locals: { user }, rewrite }
  const response = route(context as never) as Promise<Response>
  return { response, request, rewrite }
}

export const resetMocks = () => {
  env.NEWS_EDITOR_IDS = 'ed-1'
  limit.mockReset().mockResolvedValue({ allowed: true, retryAfter: 0 })
  for (const mock of Object.values(review)) {
    mock.mockReset().mockResolvedValue({ ok: true })
  }
}
