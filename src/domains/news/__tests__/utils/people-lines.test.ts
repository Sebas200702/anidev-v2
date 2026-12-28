/** Which lines stand behind a sentence about somebody. */
import { describe, expect, it } from 'vitest'
import { unsupportedProse } from '@news/utils/source-claims/eventful'
import { holdingIn } from '@news/utils/source-claims/grave'
import { buildStoryInput } from '@news/utils/story-input'
import { story } from './full-article'
import { material, signal } from './story-material'

describe('the author', () => {
  const line = { id: 'c9', text: 'Author of Lanterns of Yohira: Rei Sato.' }
  const catalog = [...story.input.catalog, line]
  const authored = { ...story, input: { ...story.input, catalog } }

  it.each([
    'The manga is written by Rei Sato.',
    'The anime is based on the manga by Rei Sato.',
    'Rei Sato is the author of the original manga.',
  ])('of a catalog line stays, and of none falls: "%s"', (text) => {
    expect(unsupportedProse([text], authored)).toEqual([])
    expect(unsupportedProse([text], story)).toEqual([text])
  })
})

describe('the title of the work', () => {
  const titled = buildStoryInput(
    material({
      entries: [],
      signals: [
        signal({
          facts: {
            language: 'en',
            labelled: true,
            events: ['premiere'],
            eventWork: 'Death Note',
            dated: ['premiere|2027-01-15|Death Note'],
            staff: ['Director: Keiichiro Saito'],
          },
        }),
      ],
    })
  )

  it('backs no word of the news', () => {
    const text = 'Keiichiro Saito has died.'
    expect(holdingIn([text], titled)).toEqual([text])
    expect(unsupportedProse([text], titled)).toEqual([text])
  })
})
