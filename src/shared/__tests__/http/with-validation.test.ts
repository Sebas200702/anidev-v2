import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

vi.mock('@config/env', () => ({ env: { NODE_ENV: 'test' } }))
vi.mock('@utils/logger-util', () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}))
vi.mock('@shared/errors/capture-error', () => ({ captureError: vi.fn() }))

const { withZodValidation } = await import('@shared/http/with-validation')

const schema = z.object({
  params: z.unknown(),
  query: z.record(z.string(), z.union([z.string(), z.array(z.string())])),
  body: z.unknown(),
})

const run = async (request: Request) => {
  const handler = vi.fn(
    async ({ validated }: { validated: z.infer<typeof schema> }) =>
      new Response(JSON.stringify(validated))
  )
  const response = await withZodValidation(schema)(handler as never)({
    request,
    params: {},
  } as never)
  return { response, handler }
}

describe('withZodValidation', () => {
  it('keeps repeated query keys as arrays', async () => {
    const { response } = await run(
      new Request('http://x/api?genre=A&genre=B&q=1')
    )
    const json = await response.json()
    expect(json.query).toEqual({ genre: ['A', 'B'], q: '1' })
  })

  it('treats an empty body as null', async () => {
    const { response } = await run(
      new Request('http://x/api', { method: 'DELETE' })
    )
    expect(response.status).toBe(200)
    expect((await response.json()).body).toBeNull()
  })

  it('returns 400 VALIDATION_ERROR for malformed JSON', async () => {
    const { response, handler } = await run(
      new Request('http://x/api', { method: 'POST', body: '{oops' })
    )
    expect(response.status).toBe(400)
    expect((await response.json()).code).toBe('VALIDATION_ERROR')
    expect(handler).not.toHaveBeenCalled()
  })

  it('returns 413 REQUEST_TOO_LARGE for an oversized body', async () => {
    const { response } = await run(
      new Request('http://x/api', {
        method: 'POST',
        body: JSON.stringify({ a: 'x'.repeat(1024 * 1024 + 10) }),
      })
    )
    expect(response.status).toBe(413)
    expect((await response.json()).code).toBe('REQUEST_TOO_LARGE')
  })
})
