/**
 * Unit tests for the JSON 405 handler.
 *
 * @module shared/http/__tests__/method-not-allowed
 */
import { describe, expect, it } from 'vitest'
import { methodNotAllowed } from '@http/method-not-allowed'

describe('methodNotAllowed', () => {
  it('answers 405 JSON with the Allow header', async () => {
    const handler = methodNotAllowed(['GET', 'DELETE'])
    const response = await handler({
      request: new Request('http://localhost/api/x', { method: 'POST' }),
    } as never)
    expect(response.status).toBe(405)
    expect(response.headers.get('Allow')).toBe('GET, DELETE')
    expect(response.headers.get('Content-Type')).toBe('application/json')
    expect(await response.json()).toMatchObject({
      data: null,
      status: 405,
      code: 'METHOD_NOT_ALLOWED',
    })
  })
})
