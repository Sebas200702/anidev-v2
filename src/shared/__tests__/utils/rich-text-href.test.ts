/**
 * Tests for the rich-text link target vetting.
 *
 * @module shared/__tests__/utils/rich-text-href
 */
import { describe, expect, it } from 'vitest'
import { parseRichText, sanitizeHref } from '@utils/rich-text'

describe('sanitizeHref', () => {
  it.each(['/.//evil.com', '/..//evil.com', '/a/..//evil.com', '/.%2e//evil'])(
    'rejects %s, whose dot-segments collapse to a protocol-relative URL',
    (raw) => {
      expect(sanitizeHref(raw)).toBeUndefined()
    }
  )

  it.each(['/./a', '/a/../b', '/..'])(
    'rejects raw dot-segments in %s',
    (raw) => {
      expect(sanitizeHref(raw)).toBeUndefined()
    }
  )

  it('keeps ordinary same-site paths internal', () => {
    expect(sanitizeHref('/anime/1/x?a=1#h')).toEqual({
      href: '/anime/1/x?a=1#h',
      internal: true,
    })
  })

  it('keeps external https links external', () => {
    expect(sanitizeHref('https://a.test')).toEqual({
      href: 'https://a.test/',
      internal: false,
    })
  })

  it('never yields a link node with a protocol-relative href', () => {
    const json = JSON.stringify(parseRichText('[x](/.//evil.com)'))
    expect(json).not.toMatch(/"href":"\/\//)
    expect(json).not.toContain('"type":"link"')
  })

  it('parses a pathological unclosed-link input in under a second', () => {
    const start = performance.now()
    parseRichText('[a('.repeat(25_000))
    expect(performance.now() - start).toBeLessThan(1000)
  })
})
