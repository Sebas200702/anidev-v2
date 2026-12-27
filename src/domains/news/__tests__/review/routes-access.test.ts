import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  actors,
  call,
  content,
  env,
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
const action = await import('@/pages/api/news/review/articles/[id]/[action]')
const story = await import('@/pages/api/news/review/stories/[storyId]/draft')
const next = await import('@/pages/api/news/review/drafts')

const routes = [
  ['save', article.PUT, { id: '1' }, content, review.save],
  [
    'publish',
    action.POST,
    { id: '1', action: 'publish' },
    content,
    review.publish,
  ],
  [
    'unpublish',
    action.POST,
    { id: '1', action: 'unpublish' },
    { version: 'v1' },
    review.unpublish,
  ],
  [
    'discard',
    action.POST,
    { id: '1', action: 'discard' },
    { version: 'v1' },
    review.discard,
  ],
  [
    'restore',
    action.POST,
    { id: '1', action: 'restore' },
    { version: 'v1' },
    review.restore,
  ],
  [
    'rewrite',
    action.POST,
    { id: '1', action: 'rewrite' },
    { version: 'v1' },
    review.rewrite,
  ],
  ['write one', story.POST, { storyId: '2' }, {}, review.writeStory],
  ['write next', next.POST, {}, {}, review.writeNext],
] as const

beforeEach(resetMocks)

describe.each(routes)('%s route', (_, route, params, body, service) => {
  it.each(['signed out', 'anonymous', 'ordinary'] as const)(
    'is the 404 page for %s, before the body is read',
    async (actor) => {
      const run = call(route, params, body, actors[actor])
      const response = await run.response
      expect(response.status).toBe(404)
      expect(run.rewrite).toHaveBeenCalledWith('/404')
      expect(run.request.bodyUsed).toBe(false)
      expect(service).not.toHaveBeenCalled()
      expect(limit).not.toHaveBeenCalled()
    }
  )

  it('is the 404 page for an editor when the list is empty', async () => {
    env.NEWS_EDITOR_IDS = undefined
    const response = await call(route, params, body, actors.editor).response
    expect(response.status).toBe(404)
    expect(service).not.toHaveBeenCalled()
  })

  it('serves an editor, never cached or indexed', async () => {
    const response = await call(route, params, body, actors.editor).response
    expect(response.status).toBe(200)
    expect(service).toHaveBeenCalledOnce()
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(response.headers.get('x-robots-tag')).toBe('noindex')
  })
})
