import { describe, expect, it } from 'vitest'
import { tokenizeJson } from '../../content/api-docs/json-tokens'
import { coalesceTokens } from '../../components/api-docs/token-classes'

describe('coalesceTokens', () => {
  it('merges classless neighbours and keeps the text lossless', () => {
    const text = '{\n  "a": [1, true]\n}'
    const segments = coalesceTokens(tokenizeJson(text))
    expect(segments.map((s) => s.text).join('')).toBe(text)
    expect(segments.filter((s) => s.className).map((s) => s.text)).toEqual([
      '"a"',
      '1',
      'true',
    ])
    expect(segments.length).toBeLessThan(tokenizeJson(text).length)
  })
})
