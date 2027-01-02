/**
 * Unit tests for the `/api/stream` request schema.
 *
 * @module domains/streaming/__tests__/schemas/stream-request-schema
 * @remarks
 * The catch-all `path` param arrives as one Astro-rest string. The schema
 * accepts the manifest shape (`{sourceId}/{expiry}/{hmac}`) and the rewritten
 * sub-request shape (`.../{kind}/{sealedBlob}`).
 */
import { describe, expect, it } from 'vitest'

const { streamRequestSchema } =
  await import('@streaming/schemas/stream-request')

const HMAC = 'a'.repeat(64)

describe('streamRequestSchema', () => {
  it('accepts the manifest shape (3 segments)', () => {
    const parsed = streamRequestSchema.parse({
      params: { path: `42/1700086400/${HMAC}` },
      body: null,
    })
    expect(parsed.params.path).toBe(`42/1700086400/${HMAC}`)
  })

  it('accepts the sub-request shape (kind + sealed blob)', () => {
    const parsed = streamRequestSchema.parse({
      params: { path: `42/1700086400/${HMAC}/pl/zTlM7GtoUrCgk4IJEESVkQ` },
      body: null,
    })
    expect(parsed.params.path).toBe(
      `42/1700086400/${HMAC}/pl/zTlM7GtoUrCgk4IJEESVkQ`
    )
  })

  it('rejects an empty catch-all path', () => {
    expect(
      streamRequestSchema.safeParse({ params: {}, body: null }).success
    ).toBe(false)
  })

  it('rejects a non-string path', () => {
    expect(
      streamRequestSchema.safeParse({ params: { path: 42 }, body: null })
        .success
    ).toBe(false)
  })

  it('reads the quality and audio a cast asks for', () => {
    const query = (value: Record<string, unknown>) =>
      streamRequestSchema.safeParse({
        params: { path: `42/1700086400/${HMAC}` },
        query: value,
        body: null,
      })
    expect(query({ height: '720', audio: 'es-419' }).data?.query).toEqual({
      height: 720,
      audio: 'es-419',
    })
    expect(query({ height: 'big' }).success).toBe(false)
    expect(query({ audio: 'x"y' }).success).toBe(false)
  })
})
