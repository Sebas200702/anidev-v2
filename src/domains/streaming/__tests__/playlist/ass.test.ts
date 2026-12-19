import { describe, expect, it } from 'vitest'
import { assToWebVtt } from '@streaming/playlist/ass'

const script = (text: string) =>
  `[Script Info]\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\nDialogue: 0,0:00:01.00,0:00:02.50,Default,,0,0,0,,${text}`

const cueText = (text: string) => assToWebVtt(script(text)).split('\n')[3]

describe('assToWebVtt', () => {
  it('converts timestamps and escapes markup characters', () => {
    expect(assToWebVtt(script('a & b < c > d\\Nnext\\hword'))).toBe(
      'WEBVTT\n\n00:00:01.000 --> 00:00:02.500\na & b < c > d\nnext word\n'.replace(
        'a & b < c > d',
        'a &amp; b &lt; c &gt; d'
      )
    )
  })

  it('strips override blocks and keeps italics balanced', () => {
    expect(cueText('{\\an8}plain {\\i1}slanted{\\i0} done')).toBe(
      'plain <i>slanted</i> done'
    )
    expect(cueText('{\\i1}never closed')).toBe('<i>never closed</i>')
  })

  it('keeps the original brace matching: a block runs to the next close brace', () => {
    expect(cueText('open { brace {\\i1}x')).toBe('open <i>x</i>')
    expect(cueText('only { open')).toBe('only { open')
  })

  it('drops drawing-only events', () => {
    expect(assToWebVtt(script('{\\p1}m 0 0 l 10 10{\\p0}'))).toBe('WEBVTT\n')
  })
})
