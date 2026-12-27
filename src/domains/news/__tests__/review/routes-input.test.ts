import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  actors,
  call,
  content,
  limit,
  resetMocks,
  review,
} from './routes-support'

vi.mock('@config/env', async () => ({
  env: (await import('./routes-support')).env,
}))
vi.mock('@news/services/review', async () => ({
  reviewService: (await import('./routes-support')).review,
}))
vi.mock('@middleware/rate-limit', async () => ({
  NEWS_AI_RATE_LIMIT: 6,
  enforceRateLimit: (await import('./routes-support')).limit,
  createRateLimitedResponse: () => new Response(null, { status: 429 }),
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

const article = await import('@/pages/api/news/review/articles/[id]')
const next = await import('@/pages/api/news/review/drafts')

beforeEach(resetMocks)

describe('editor route input', () => {
  const editor = actors.editor
  const status = async (body: unknown) =>
    (await call(article.PUT, { id: '1' }, body, editor).response).status

  it.each([
    ['HTML', { ...content, title: '<b>x</b>' }],
    ['an unknown field', { ...content, approvedBy: 'x' }],
    ['a URL as artwork', { ...content, opening: 'https://evil.test/a.png' }],
    ['three inline images', { ...content, inline: [1, 2, 3] }],
    ['an empty title', { ...content, title: ' ' }],
    ['no body', { ...content, blocks: [] }],
    [
      'a block type of its own',
      {
        ...content,
        blocks: [{ type: 'trailer', text: 'x' }],
      },
    ],
    ['no version', { ...content, version: undefined }],
  ])('refuses %s', async (_, body) => {
    expect(await status(body)).toBe(400)
    expect(review.save).not.toHaveBeenCalled()
  })

  it('answers a stale version with 409 and its message', async () => {
    review.save.mockResolvedValue({
      ok: false,
      reason: 'stale',
      message: 'Changed',
    })
    const response = await call(article.PUT, { id: '1' }, content, editor)
      .response
    expect(response.status).toBe(409)
    expect((await response.json()).data.message).toBe('Changed')
  })

  it('limits AI actions per editor', async () => {
    limit.mockResolvedValue({ allowed: false, retryAfter: 30 })
    const response = await call(next.POST, {}, {}, editor).response
    expect(response.status).toBe(429)
    expect(limit).toHaveBeenCalledWith(['rl:news-ai:ed-1'], 6)
    expect(review.writeNext).not.toHaveBeenCalled()
  })

  it('does not spend the AI budget on the other actions', async () => {
    await call(article.PUT, { id: '1' }, content, editor).response
    expect(limit).not.toHaveBeenCalled()
  })
})
