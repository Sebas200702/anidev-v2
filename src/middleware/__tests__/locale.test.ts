import { describe, expect, it } from 'vitest'
import { localizeResponse } from '@middleware/locale'

const ORIGIN = 'https://anidev.app'

const redirect = () =>
  new Response(null, { status: 301, headers: { Location: '/anime/1/slug' } })

describe('localizeResponse', () => {
  it('returns English responses untouched', () => {
    const response = redirect()
    expect(localizeResponse(response, 'en', ORIGIN)).toBe(response)
  })

  it('keeps a redirect in the language and unindexed while beta', () => {
    const localized = localizeResponse(redirect(), 'es-419', ORIGIN)
    expect(localized.status).toBe(301)
    expect(localized.headers.get('Location')).toBe('/es/anime/1/slug')
    expect(localized.headers.get('X-Robots-Tag')).toBe('noindex, follow')
  })
})
