/** What may stand once the sentence before it is gone. */
import { describe, expect, it } from 'vitest'
import { leansOnCut } from '@news/services/composer/leans'
import { story } from './full-article'

const GONE = 'A visual shows the new hero Orhun Dura and the actor Hiro Hanno.'
const leans = (text: string, hasFallen = true) =>
  leansOnCut(story)(text, { hasFallen, fallen: [GONE], kept: [] })

describe('a sentence after one that went', () => {
  it.each([
    'He joins a tournament.',
    'These appear in the visual.',
    'Meanwhile, they leave the town.',
    'When she returns, the school closes.',
    'Both actors return.',
    'The film opened in July.',
    'Hanno also wrote the song.',
  ])('goes when its referent did: %s', (text) => {
    expect(leans(text)).toBe(true)
  })

  it.each([
    "The season follows Orhun, who enters a tournament at his clan's request.",
    'Meanwhile, children begin disappearing across town.',
    'The franchise has sold over 6.6 million copies.',
    'Emi Oka says she enjoys the role.',
    'An anime film released in July 2022.',
  ])('stays when it is understood alone: %s', (text) => {
    expect(leans(text)).toBe(false)
  })

  it('leans on nothing that stayed', () => {
    expect(leans('He joins a tournament.', false)).toBe(false)
  })
})
