/**
 * Unit tests for the signed playback source URL contract.
 *
 * @module domains/anime/__tests__/schemas/anime-episode-playback-schema
 * @remarks
 * Pins that the progressive-mp4 `/full` variant path minted by the streaming
 * domain is accepted, while any other trailing segment is rejected.
 */
import { describe, expect, it } from 'vitest'
import { animeEpisodePlaybackSourceSchema } from '@anime/schemas/anime-episode-playback-schema'
import {
  buildSignedPlayback,
  VALID_HMAC,
} from '@/test-utils/signed-playback-fixture'

const base = buildSignedPlayback().sub[0]
const prefix = `/api/stream/200420.monoschinos.sub/1798070400/${VALID_HMAC}`
const parse = (url: string) =>
  animeEpisodePlaybackSourceSchema.safeParse({ ...base, url })

describe('animeEpisodePlaybackSourceSchema url', () => {
  it('accepts the manifest path', () => {
    expect(parse(prefix).success).toBe(true)
  })

  it('accepts the progressive /full variant path', () => {
    expect(parse(`${prefix}/full`).success).toBe(true)
  })

  it.each(['/seg/abc', '/fullx', '/full/', '/full/full'])(
    'rejects the %s suffix',
    (suffix) => {
      expect(parse(`${prefix}${suffix}`).success).toBe(false)
    }
  )
})
