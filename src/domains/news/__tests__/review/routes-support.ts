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
}
export const limit = vi.fn()

export const content = {
  title: 'Title',
  standfirst: 'Standfirst',
  blocks: [{ text: 'Text', from: 0 }],
  entry: null,
  opening: null,
  inline: [],
  version: 'v1',
}

export const asShown = { version: 'v1', shown: 'a'.repeat(32) }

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
  const rewrite = vi.fn(
    async (_: URL) => new Response('404 page', { status: 404 })
  )
  const url = new URL(request.url)
  const context = { params, request, url, locals: { user }, rewrite }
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
