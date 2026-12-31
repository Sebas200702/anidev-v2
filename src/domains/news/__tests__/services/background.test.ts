import { describe, expect, it, vi } from 'vitest'
import { checkBackground } from '@news/services/composer/background'
import { factsIn } from '@news/utils/background-facts'

const check = vi.hoisted(() => vi.fn())

vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))
vi.mock('@news/tools/check-facts', () => ({ checkFacts: check }))

const subject = { type: 'staff' as const, id: 7 }

describe('factsIn', () => {
  it.each([
    ['Ken Abe was born in April 1946.', 'born', '1946-04'],
    ['He died on December 21, 2026.', 'died', '2026-12-21'],
    ['It is an original anime.', 'source', 'original'],
    ['The show is based on the manga of Ken.', 'source', 'manga'],
    ['It is animated by Studio Moo.', 'studio', 'Studio Moo'],
  ])('reads %s', (text, relation, value) => {
    expect(factsIn(text)).toContainEqual({ relation, value })
  })
})

describe('checkBackground', () => {
  const sentences = ['Ken Abe was born in 1950.', 'He died in 2026.']

  it('keeps what is denied and what is confirmed, not the rest', async () => {
    check.mockResolvedValue([
      {
        relation: 'born',
        value: '1950',
        verdict: 'contradicted',
        catalog: '1946',
      },
      { relation: 'died', value: '2026', verdict: 'confirmed', catalog: null },
    ])

    const found = await checkBackground(sentences, subject)

    expect([...found.denied]).toEqual([[sentences[0], 'born: 1946']])
    expect(found.confirmed).toEqual([
      { text: 'Our catalog (background): died 2026' },
    ])
  })

  it('asks nothing without a sure entry, and survives a failed read', async () => {
    check.mockReset().mockRejectedValue(new Error('down'))

    expect((await checkBackground(sentences, undefined)).denied.size).toBe(0)
    expect(check).not.toHaveBeenCalled()
    expect((await checkBackground(sentences, subject)).denied.size).toBe(0)
  })
})
