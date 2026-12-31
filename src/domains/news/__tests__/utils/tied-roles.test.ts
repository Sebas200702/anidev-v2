/** A role is only that of the person its sentence gives it to. */
import { describe, expect, it } from 'vitest'
import { claim, pages } from '@news/__tests__/fixtures/source-claims'
import { factsOfReading } from '@news/utils/source-claims'
import { verifyClaim } from '@news/utils/source-claims/verify'
import { mergeFacts } from '@news/utils/story-input'
import { signal } from './story-material'

const roleOf = (
  sentence: string,
  value: string,
  role: string,
  kind: 'cast' | 'staff' = 'staff'
) => {
  const said = claim({
    kind,
    value,
    paragraph: 1,
    quote: sentence.replace(/\.$/, ''),
    extras: { role },
  })
  const kept = verifyClaim(said, [{ ...pages[0], paragraphs: [sentence] }])
  return kept && (kept.extras.role ?? '')
}
const ABE = 'Ken Abe'
const SUZUKI = 'Tomohiro Suzuki'

describe('a job', () => {
  it.each([
    [`${SUZUKI} is the script writer and ${ABE} directs.`, SUZUKI],
    [`${SUZUKI} is the script writer and ${ABE} is the director.`, SUZUKI],
    [`Its director is ${ABE} and its script writer is ${SUZUKI}.`, SUZUKI],
    [`Director: ${ABE}; Script: ${SUZUKI}.`, SUZUKI],
    [`${SUZUKI} works under director ${ABE}.`, SUZUKI],
    [`Directed by ${ABE}, with scripts by ${SUZUKI}.`, SUZUKI],
    [`${ABE} is the former director.`, ABE],
  ])('of another drops the claim: "%s"', (sentence, name) => {
    expect(roleOf(sentence, name, 'Director')).toBeNull()
  })

  it.each([
    [`Director: ${ABE}; Script: ${SUZUKI}.`, ABE, 'Director'],
    [`Director: ${ABE}; Script: ${SUZUKI}.`, SUZUKI, 'Script'],
    [`Director: ${ABE}, Script: ${SUZUKI}.`, SUZUKI, 'Script'],
    [`${ABE} directs and ${SUZUKI} writes the scripts.`, ABE, 'Director'],
    [`The anime is directed by ${ABE} and ${SUZUKI}.`, SUZUKI, 'Director'],
    [`${ABE}, the director, works with ${SUZUKI}.`, ABE, 'director'],
    [`Director ${ABE} works on it.`, ABE, 'Director'],
  ])('of its own is kept: "%s"', (sentence, name, role) => {
    expect(roleOf(sentence, name, role)).toBe(role)
  })

  it('is no sentence of the page, nor a word that is no job', () => {
    const sentence = `${ABE} was arrested at the studio.`
    expect(roleOf(sentence, ABE, 'arrested')).toBe('')
    expect(roleOf(sentence, ABE, 'was arrested at the studio')).toBe('')
  })
})

describe('a part', () => {
  const list = 'Emi Oka plays Vera, and Jiro Abe plays Otto.'
  it('is of whom the sentence gives it to', () => {
    expect(roleOf(list, 'Emi Oka', 'Vera', 'cast')).toBe('Vera')
    expect(roleOf(list, 'Jiro Abe', 'Otto', 'cast')).toBe('Otto')
    expect(roleOf(list, 'Jiro Abe', 'Vera', 'cast')).toBeNull()
    const brackets = 'Vera (voiced by Emi Oka), Otto (voiced by Jiro Abe).'
    expect(roleOf(brackets, 'Jiro Abe', 'Otto', 'cast')).toBe('Otto')
    expect(roleOf(brackets, 'Emi Oka', 'Otto', 'cast')).toBeNull()
  })
})

describe('a page of another work', () => {
  const readFor = (eventWork: string) =>
    factsOfReading(
      { main: claim({}), claims: [claim({})] },
      pages,
      mergeFacts([signal({ facts: { labelled: true, eventWork } })])
    )
  it('does not confirm the main claim', () => {
    expect(readFor('Bocchi the Rock')?.isMainRead).toBe(false)
    expect(readFor('Foo')?.isMainRead).toBe(true)
    expect(readFor('Foo: The Long Way')?.isMainRead).toBe(false)
  })
})
