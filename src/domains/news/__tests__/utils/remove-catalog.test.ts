import { describe, expect, it } from 'vitest'
import { newsContentSchema } from '@news/schemas'
import type { NewsBlock } from '@news/types'
import { buildBody } from '@news/utils/editor-body'

const stored: NewsBlock[] = [
  { type: 'paragraph', text: 'One.' },
  { type: 'catalog', section: 'synopsis' },
  { type: 'catalog', section: 'cast' },
]
const content = (removed?: number[]) =>
  newsContentSchema.parse({
    title: 'T',
    standfirst: '',
    blocks: [{ from: 0, text: 'One.' }],
    entry: null,
    opening: null,
    inline: [],
    version: 'v',
    ...(removed && { removed }),
  })

describe('catalog blocks on save', () => {
  it('stay unless the editor takes one out', () => {
    expect(buildBody(content(), stored)).toEqual(stored)
    expect(buildBody(content([2]), stored)).toEqual(stored.slice(0, 2))
  })

  it('never removes a text block that way', () => {
    expect(buildBody(content([0]), stored)).toEqual(stored)
  })
})
