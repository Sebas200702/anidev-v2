import { describe, expect, it } from 'vitest'
import {
  buildRequestPath,
  buildRequestUrl,
  buildSamples,
} from '@shared/content/api-docs/samples'

describe('buildRequestPath', () => {
  it('fills path params and encodes them', () => {
    expect(buildRequestPath('/anime/:malId/full', { malId: '5114' }, {})).toBe(
      '/anime/5114/full'
    )
    expect(buildRequestPath('/x/:id', { id: 'a/b' }, {})).toBe('/x/a%2Fb')
  })

  it('appends non-empty query params in order and skips blanks', () => {
    expect(
      buildRequestPath('/anime', {}, { genre: 'Action', year: '', limit: '5' })
    ).toBe('/anime?genre=Action&limit=5')
  })

  it('keeps an unfilled path param visible', () => {
    expect(buildRequestPath('/anime/:malId', {}, {})).toBe('/anime/:malId')
  })
})

describe('buildRequestUrl', () => {
  it('prefixes the base url', () => {
    expect(buildRequestUrl('https://anidev.app/api', '/anime/1')).toBe(
      'https://anidev.app/api/anime/1'
    )
  })
})

describe('buildSamples', () => {
  const url = 'https://anidev.app/api/search?q=bebop&type=anime'
  const samples = buildSamples(url)

  it('returns curl, javascript and python in order', () => {
    expect(samples.map((sample) => sample.language)).toEqual([
      'curl',
      'javascript',
      'python',
    ])
  })

  it('embeds the url in every sample', () => {
    for (const sample of samples) expect(sample.code).toContain(url)
  })

  it('uses each language idiom', () => {
    expect(samples[0].code).toBe(`curl "${url}"`)
    expect(samples[1].code).toContain('await fetch(')
    expect(samples[1].code).toContain('res.json()')
    expect(samples[2].code).toContain('requests.get(')
    expect(samples[2].code).toContain('.json()')
  })

  it('escapes double quotes in curl', () => {
    expect(buildSamples('https://x.test/a?b="c"')[0].code).toBe(
      'curl "https://x.test/a?b=%22c%22"'
    )
  })
})
