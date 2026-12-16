import { describe, expect, it } from 'vitest'
import {
  buildMetaDescription,
  META_DESCRIPTION_MAX,
} from '@seo/utils/meta-description'

const FALLBACK = 'Watch Cowboy Bebop on AniDev.'

describe('buildMetaDescription', () => {
  it('returns a short clean text unchanged', () => {
    expect(buildMetaDescription('A bounty hunter story.', FALLBACK)).toBe(
      'A bounty hunter story.'
    )
  })

  it('strips HTML tags and decodes common entities', () => {
    expect(
      buildMetaDescription(
        '<p>Spike &amp; Jet <b>hunt</b> bounties.</p>',
        FALLBACK
      )
    ).toBe('Spike & Jet hunt bounties.')
  })

  it('strips MAL boilerplate', () => {
    expect(
      buildMetaDescription(
        'A tale of heroes.\n\n[Written by MAL Rewrite]',
        FALLBACK
      )
    ).toBe('A tale of heroes.')
    expect(
      buildMetaDescription('A tale. (Source: Crunchyroll News)', FALLBACK)
    ).toBe('A tale.')
  })

  it('strips markdown, links and spoiler fragments', () => {
    expect(
      buildMetaDescription(
        '**Bold** and __under__ [link](https://x.test) ~!secret!~ end.',
        FALLBACK
      )
    ).toBe('Bold and under link end.')
  })

  it('collapses whitespace', () => {
    expect(buildMetaDescription('a \n\n  b\t c', FALLBACK)).toBe('a b c')
  })

  it('trims on a word boundary within the limit, with an ellipsis', () => {
    const text = 'word '.repeat(80)
    const out = buildMetaDescription(text, FALLBACK)
    expect(out.length).toBeLessThanOrEqual(META_DESCRIPTION_MAX)
    expect(out.endsWith('…')).toBe(true)
    expect(out.endsWith(' …')).toBe(false)
    expect(
      out
        .slice(0, -1)
        .split(' ')
        .every((w) => w === 'word')
    ).toBe(true)
  })

  it('hard-cuts a text with no spaces', () => {
    const out = buildMetaDescription('x'.repeat(400), FALLBACK)
    expect(out.length).toBeLessThanOrEqual(META_DESCRIPTION_MAX)
    expect(out.endsWith('…')).toBe(true)
  })

  it.each([undefined, null, '', '   ', '<p></p>', '[Written by MAL Rewrite]'])(
    'uses the fallback for empty input %j',
    (input) => {
      expect(buildMetaDescription(input, FALLBACK)).toBe(FALLBACK)
    }
  )

  it('uses the fallback for the "No synopsis available." placeholder', () => {
    expect(buildMetaDescription('No synopsis available.', FALLBACK)).toBe(
      FALLBACK
    )
    expect(buildMetaDescription('no synopsis available', FALLBACK)).toBe(
      FALLBACK
    )
  })
})
