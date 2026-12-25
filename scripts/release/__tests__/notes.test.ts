import { describe, expect, it } from 'vitest'
import { isAnnounceable } from '@scripts/release/discord/announce-rule'
import { buildDescription } from '@scripts/release/discord/description'
import { parseReleaseNotes } from '@scripts/release/discord/notes'
import { BODY } from './support/fixtures'

const empty = { breaking: [], features: [], fixes: [], performance: [] }

describe('parseReleaseNotes', () => {
  it('groups entries, strips links and capitalizes after the scope', () => {
    expect(parseReleaseNotes(BODY)).toEqual({
      breaking: ['**api:** The old route is gone, use the new one'],
      features: [
        '**continue:** Remove titles from the list and fall back to other artwork',
      ],
      fixes: ['Stop the player on leave'],
      performance: ['**media:** Cache the banner'],
    })
  })

  it('drops every other section', () => {
    const body = '### Documentation\n\n* a\n\n### Continuous Integration\n\n* b'
    expect(parseReleaseNotes(body)).toEqual(empty)
  })
})

describe('isAnnounceable', () => {
  it('needs a feature or a breaking change', () => {
    expect(isAnnounceable({ ...empty, features: ['x'] })).toBe(true)
    expect(isAnnounceable({ ...empty, breaking: ['x'] })).toBe(true)
    expect(isAnnounceable({ ...empty, fixes: ['x'] })).toBe(false)
    expect(isAnnounceable({ ...empty, performance: ['x'] })).toBe(false)
  })
})

describe('buildDescription', () => {
  it('orders the groups with breaking changes first and omits empty ones', () => {
    expect(
      buildDescription({ ...empty, breaking: ['B'], features: ['F'] })
    ).toBe('**⚠️ Breaking changes**\n• B\n\n**✨ New**\n• F')
    const all = buildDescription(parseReleaseNotes(BODY))
    expect(all.indexOf('✨ New')).toBeLessThan(all.indexOf('🐛 Fixed'))
    expect(all.indexOf('🐛 Fixed')).toBeLessThan(all.indexOf('⚡ Faster'))
  })

  it('cuts long lists and stays under the Discord limit', () => {
    const many = Array.from({ length: 40 }, (_, i) => `${i} ${'x'.repeat(500)}`)
    const text = buildDescription({
      breaking: many,
      features: many,
      fixes: many,
      performance: many,
    })
    expect(text.length).toBeLessThanOrEqual(4096)
    expect(text).toMatch(/…and \d+ more/)
  })

  it('counts exactly what it hides', () => {
    const features = Array.from({ length: 11 }, (_, i) => `F${i}`)
    expect(buildDescription({ ...empty, features })).toContain('…and 3 more')
  })
})
