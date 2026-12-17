import { describe, expect, it } from 'vitest'
import { buildAuthHref, buildProviderHref } from '@auth/utils/auth-href'

describe('buildAuthHref', () => {
  it('carries the destination, and omits it for the home page', () => {
    expect(buildAuthHref('/login', '/anime/1/x?tab=a')).toBe(
      '/login?callbackURL=%2Fanime%2F1%2Fx%3Ftab%3Da'
    )
    expect(buildAuthHref('/register', '/')).toBe('/register')
  })
})

describe('buildProviderHref', () => {
  it('lands on the onboarding and sends failures back to the form', () => {
    const params = new URL(
      buildProviderHref('google', '/login', '/music'),
      'https://anidev.example'
    ).searchParams
    expect(params.get('callbackURL')).toBe('/onboarding?callbackURL=%2Fmusic')
    expect(params.get('errorCallbackURL')).toBe('/login?callbackURL=%2Fmusic')
  })
})
