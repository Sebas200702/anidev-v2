/**
 * Optional visibility when a playlist is created.
 *
 * @module domains/user/__tests__/schemas/playlist-create-visibility
 */
vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

import { describe, expect, it, vi } from 'vitest'
import { createPlaylistRequestSchema } from '@user/schemas'

const parse = (body: object) => createPlaylistRequestSchema.safeParse({ body })

describe('createPlaylistRequestSchema', () => {
  it('still accepts a body with only a name', () => {
    expect(parse({ name: 'Mix' }).success).toBe(true)
  })

  it('accepts a visibility', () => {
    expect(parse({ name: 'Mix', visibility: 'published' }).success).toBe(true)
  })

  it('rejects an unknown visibility', () => {
    expect(parse({ name: 'Mix', visibility: 'friends' }).success).toBe(false)
  })
})
