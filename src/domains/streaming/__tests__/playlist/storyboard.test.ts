/**
 * Unit tests for the storyboard VTT rewriter.
 *
 * @module domains/streaming/__tests__/playlist/storyboard
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    MIRURO_SEAL_KEY: 'a54d389c18527d9fd3e7f0643e27edbe',
  },
}))

const { rewriteStoryboardVtt } = await import('@streaming/playlist')
const { unseal } = await import('@streaming/crypto')

const ctx = {
  sourceId: '9.sun.sub',
  expiry: '1700086400',
  hmac: 'a'.repeat(64),
}
const prefix = `/api/stream/9.sun.sub/1700086400/${'a'.repeat(64)}/sp/`

const spriteOf = (line: string): string => {
  const blob = line.slice(prefix.length).split('#')[0] ?? ''
  return unseal(blob)
}

const cue = (payload: string): string =>
  `WEBVTT\n\n00:00:00.000 --> 00:00:01.000\n${payload}`

describe('rewriteStoryboardVtt', () => {
  it('rewrites an origin-relative sprite path to a signed same-origin sprite URL', () => {
    const vtt = [
      'WEBVTT',
      '',
      '1',
      '00:00:00.000 --> 00:00:05.000',
      '/a/hash.jpeg#xywh=0,0,320,180',
      '',
      '2',
      '00:00:05.000 --> 00:00:10.000',
      '/a/hash.jpeg#xywh=320,0,320,180',
      '',
    ].join('\n')
    const out = rewriteStoryboardVtt(
      vtt,
      'https://cdn.example.com/a/vtt.jpeg',
      ctx
    )
    const lines = out.split('\n')
    expect(lines[0]).toBe('WEBVTT')
    expect(lines).toContain('1')
    expect(lines).toContain('00:00:05.000 --> 00:00:10.000')
    const cues = lines.filter((line) => line.startsWith(prefix))
    expect(cues).toHaveLength(2)
    expect(cues[1]?.endsWith('#xywh=320,0,320,180')).toBe(true)
    expect(spriteOf(cues[0] ?? '')).toBe('https://cdn.example.com/a/hash.jpeg')
    expect(out).not.toContain('cdn.example.com')
  })

  it('resolves relative sprites, handles several sprites, CRLF and NOTE blocks', () => {
    const vtt = [
      `${String.fromCharCode(0xfeff)}WEBVTT`,
      '',
      'NOTE provider comment',
      '',
      '00:00:00.000 --> 00:00:05.000',
      'thumbnails/sprite_0.webp#xywh=0,0,160,90',
      '',
      '00:00:05.000 --> 00:00:10.000',
      'thumbnails/sprite_1.webp#xywh=0,0,160,90',
    ].join('\r\n')
    const out = rewriteStoryboardVtt(
      vtt,
      'https://cdn.example.com/p/preview/thumbnails.vtt',
      ctx
    )
    expect(out).not.toContain('NOTE')
    expect(out).not.toContain('\r')
    const cues = out.split('\n').filter((line) => line.startsWith(prefix))
    expect(cues.map(spriteOf)).toEqual([
      'https://cdn.example.com/p/preview/thumbnails/sprite_0.webp',
      'https://cdn.example.com/p/preview/thumbnails/sprite_1.webp',
    ])
  })

  it.each([
    [
      'a body that is not WEBVTT',
      'hello\n\n00:00:00.000 --> 00:00:01.000\na.jpg#xywh=0,0,1,1',
    ],
    ['a cue payload that is not a sprite rect', cue('hello')],
    [
      'an extra payload line left unrewritten',
      cue('a.jpg#xywh=0,0,1,1\nb.jpg'),
    ],
    ['a document without cues', 'WEBVTT\n\n'],
    [
      'a rect beyond the 8192 px texture limit',
      cue('a.jpg#xywh=0,8100,320,180'),
    ],
    [
      'a sprite on an internal host',
      cue('http://127.0.0.1/a.jpg#xywh=0,0,1,1'),
    ],
    ['a sprite with a non-http scheme', cue('file:///etc/passwd#xywh=0,0,1,1')],
  ])('rejects %s', (_label, vtt) => {
    expect(() =>
      rewriteStoryboardVtt(vtt, 'https://cdn.example.com/a.vtt', ctx)
    ).toThrow()
  })
})
