import { describe, expect, it } from 'vitest'
import { localizeResponse, readLocale } from '@middleware/locale'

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

describe('readLocale', () => {
  const read = (path: string, locale?: 'es-419') => {
    const context = {
      url: new URL(`${ORIGIN}${path}`),
      locals: { locale } as App.Locals,
    }
    readLocale(context, async () => new Response())
    return context.locals.locale
  }

  it('takes the language from the URL', () => {
    expect(read('/es/anime')).toBe('es-419')
    expect(read('/anime')).toBe('en')
  })

  it('keeps the language when a page rewrites to an unprefixed path', () => {
    expect(read('/404', 'es-419')).toBe('es-419')
  })
})
