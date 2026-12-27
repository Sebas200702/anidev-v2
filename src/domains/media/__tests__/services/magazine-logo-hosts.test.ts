/**
 * The two Wikimedia hosts magazine logos are stored on.
 *
 * @module domains/media/__tests__/services/magazine-logo-hosts
 */
import { describe, expect, it } from 'vitest'
import {
  MEDIA_BOT_USER_AGENT,
  upstreamHeaders,
} from '@media/services/media-fetch/headers'
import { detectMediaSource } from '@media/mappers/media-assets/detect-source'

const SOURCES = [
  'https://upload.wikimedia.org/wikipedia/commons/2/2d/Logo.png',
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d6/Logo.svg/500px-Logo.svg.png',
]

describe.each(SOURCES)('magazine logo source %s', (src) => {
  it('is fetched as the bot Wikimedia asks for, without a referrer', () => {
    const headers = upstreamHeaders(src, 'image/*')
    expect(headers).toMatchObject({ 'User-Agent': MEDIA_BOT_USER_AGENT })
    expect(headers).not.toHaveProperty('Referer')
  })

  it('is listed as a custom source', () => {
    expect(detectMediaSource(src)).toBe('custom')
  })
})
