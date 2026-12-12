import { describe, expect, it } from 'vitest'
import {
  buildSourceRef,
  isSourceRef,
  parseSourceRef,
  SOURCE_REF_PATTERN,
} from '../../source-ref'

describe('source ref', () => {
  it('builds episodeId.provider.audio', () => {
    expect(buildSourceRef(42, 'sun', 'sub')).toBe('42.sun.sub')
  })

  it('parses a ref back into its parts', () => {
    expect(parseSourceRef('42.sun.dub')).toEqual({
      episodeId: 42,
      provider: 'sun',
      audio: 'dub',
    })
  })

  it('keeps hyphens and underscores in the provider', () => {
    const ref = buildSourceRef(7, 'my_prov-2', 'sub')
    expect(parseSourceRef(ref as string)).toEqual({
      episodeId: 7,
      provider: 'my_prov-2',
      audio: 'sub',
    })
  })

  it.each([
    '',
    '42',
    '42.sun',
    'x.sun.sub',
    '42.sun.raw',
    '42..sub',
    '42.su n.sub',
    '42.sun.sub.extra',
    '42.s/un.sub',
    '-1.sun.sub',
  ])('rejects %j', (value) => {
    expect(parseSourceRef(value)).toBeUndefined()
    expect(isSourceRef(value)).toBe(false)
    expect(SOURCE_REF_PATTERN.test(value)).toBe(false)
  })

  it('refuses to build a ref for a provider that is not URL-safe', () => {
    expect(buildSourceRef(1, 'bad/provider', 'sub')).toBeUndefined()
    expect(buildSourceRef(1, '', 'sub')).toBeUndefined()
  })
})
