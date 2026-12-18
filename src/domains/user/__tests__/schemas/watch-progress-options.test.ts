/**
 * The optional fields of the watch progress body.
 *
 * @module domains/user/__tests__/schemas/watch-progress-options
 */
vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

import { describe, expect, it, vi } from 'vitest'
import { putWatchProgressRequestSchema } from '@user/schemas'

const body = { animeId: 1, episodeId: 2, progressSeconds: 10 }
const parse = (extra: object) =>
  putWatchProgressRequestSchema.safeParse({ body: { ...body, ...extra } })

describe('putWatchProgressRequestSchema', () => {
  it('still accepts the old body', () => {
    expect(parse({}).success).toBe(true)
  })

  it('accepts the two optional fields', () => {
    const parsed = parse({ moveInList: true, completionThreshold: 0.8 })
    expect(parsed.success).toBe(true)
  })

  it('rejects wrong types', () => {
    expect(parse({ moveInList: 'yes' }).success).toBe(false)
    expect(parse({ completionThreshold: 'x' }).success).toBe(false)
  })
})
