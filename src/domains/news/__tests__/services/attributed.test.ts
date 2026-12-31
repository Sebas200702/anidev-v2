import { describe, expect, it } from 'vitest'
import { lostSources } from '@news/services/composer/attributed'
import type { NewsDraft } from '@news/types'

const pages = [
  'According to his website, his most recent manga was published in October 1991.',
]
const flags = (text: string) =>
  lostSources(
    { standfirst: '', body: [{ type: 'paragraph', text }] } as NewsDraft,
    pages
  ).map((flag) => flag.text)

describe('lostSources', () => {
  it('flags a claim that dropped who says it', () => {
    const text = 'His most recent manga appeared in October 1991.'
    expect(flags(text)).toEqual([text])
  })

  it.each([
    'According to his website, his most recent manga appeared in October 1991.',
    'He debuted as a manga creator in 1967.',
  ])('leaves %s', (text) => {
    expect(flags(text)).toEqual([])
  })
})
