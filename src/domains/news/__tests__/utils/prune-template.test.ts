/** A template draft is not pruned. */
import { describe, expect, it } from 'vitest'
import type { NewsDraft } from '@news/types'
import { pruneStory } from '@news/utils/prune-draft'
import { buildStoryInput } from '@news/utils/story-input'
import { material } from './story-material'

describe('a template draft', () => {
  const story = buildStoryInput(material())
  const text = 'A sequel film was announced. Its director died.'
  const template: NewsDraft = {
    title: 'Frieren',
    standfirst: '',
    body: [{ type: 'paragraph', text }],
    composedBy: 'template',
    checkFlags: [],
    modelName: null,
  }

  it('is doubted for its grave words alone', () => {
    const { faultsIn } = pruneStory(template, story, ['Nothing of it.'])
    expect(faultsIn(template)).toEqual(['Its director died.'])
  })
})
