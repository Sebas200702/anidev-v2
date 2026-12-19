import { describe, expect, it } from 'vitest'
import { decodeText, repairMojibake } from '@utils/text-encoding'

const encoder = new TextEncoder()
/** Simulates the upstream bug: UTF-8 bytes read as windows-1252, re-encoded. */
const CP1252_HIGH: Record<number, number> = {
  8364: 0x80,
  8218: 0x82,
  402: 0x83,
  8222: 0x84,
  8230: 0x85,
  8224: 0x86,
  8225: 0x87,
  710: 0x88,
  8240: 0x89,
  352: 0x8a,
  8249: 0x8b,
  338: 0x8c,
  381: 0x8e,
  8216: 0x91,
  8217: 0x92,
  8220: 0x93,
  8221: 0x94,
  8226: 0x95,
  8211: 0x96,
  8212: 0x97,
  732: 0x98,
  8482: 0x99,
  353: 0x9a,
  8250: 0x9b,
  339: 0x9c,
  382: 0x9e,
  376: 0x9f,
}
const REVERSE = new Map(Object.entries(CP1252_HIGH).map(([k, v]) => [v, +k]))
const corrupt = (text: string) =>
  Array.from(encoder.encode(text), (byte) =>
    String.fromCodePoint(REVERSE.get(byte) ?? byte)
  ).join('')

const SAMPLE = 'á é í ó ú ñ ¿ ¡ — – ’ “ ” … Ü À É « »'

describe('repairMojibake', () => {
  it('repairs windows-1252 double-encoded UTF-8', () => {
    expect(repairMojibake(corrupt(SAMPLE))).toBe(SAMPLE)
  })

  it('repairs the reported Spanish line', () => {
    const broken =
      'Cuando me viste, pensaste cuÃ¡l serÃ­a la mejor manera de pelear conmigo, Â¿no?'
    expect(repairMojibake(broken)).toBe(
      'Cuando me viste, pensaste cuál sería la mejor manera de pelear conmigo, ¿no?'
    )
  })

  it('repairs dashes and curly quotes', () => {
    expect(repairMojibake('â€” â€“ â€™ â€œhiâ€\u009d')).toBe('— – ’ “hi”')
  })

  it('leaves correct text untouched', () => {
    for (const text of [
      SAMPLE,
      'Ãngel Ñandú',
      'Pão e Ãgua',
      '日本語',
      'plain',
    ]) {
      expect(repairMojibake(text)).toBe(text)
    }
  })

  it('leaves text that does not round-trip to valid UTF-8 untouched', () => {
    const odd = 'Ã y Â¿ sin sentido Ã©x 中'
    expect(repairMojibake(odd)).toBe(odd)
  })
})

describe('decodeText', () => {
  it('decodes valid UTF-8 and strips nothing else', () => {
    expect(decodeText(encoder.encode(SAMPLE))).toBe(SAMPLE)
  })

  it('falls back to windows-1252 for non UTF-8 bytes', () => {
    expect(decodeText(Uint8Array.from([0x63, 0x75, 0xe1, 0x6c]))).toBe('cuál')
  })

  it('repairs double-encoded bytes', () => {
    expect(decodeText(encoder.encode(corrupt(SAMPLE)))).toBe(SAMPLE)
  })
})
