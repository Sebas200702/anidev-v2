import type { APIContext } from 'astro'
import { describe, expect, it, vi } from 'vitest'
import { hideFromVisitors, isHidden } from '@news/middleware/editor-gate'

vi.mock('@news/policies/editor', () => ({
  editorIdOf: ({ user }: { user?: { id: string } }) =>
    user?.id === 'ed' ? 'ed' : null,
}))

const run = async (routePattern: string, user?: { id: string }) => {
  const next = vi.fn(async () => new Response('page'))
  const context = { routePattern, locals: { user } } as unknown as APIContext
  const response = (await hideFromVisitors(context, next)) as Response
  return { response, next }
}

describe('hideFromVisitors', () => {
  it.each([
    '/news/review',
    '/news/review/[id]/preview',
    '/api/news/review/drafts',
  ])('answers %s with a bare 404 Astro redraws', async (path) => {
    const { response, next } = await run(path, { id: 'reader' })

    expect([response.status, response.body]).toEqual([404, null])
    expect(isHidden(response)).toBe(true)
    expect(next).not.toHaveBeenCalled()
  })

  it.each([
    ['an editor', '/news/review', { id: 'ed' }],
    ['another route', '/news/[id]/[...slug]', undefined],
    ['the redrawn page', '/404', undefined],
  ])('lets %s through', async (_, path, user) => {
    const { response, next } = await run(path, user)

    expect(next).toHaveBeenCalledOnce()
    expect(isHidden(response)).toBe(false)
  })
})
