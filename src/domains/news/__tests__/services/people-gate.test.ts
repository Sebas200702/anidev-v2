/** What an adversarial review published about real people, and may not. */
import './gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { calm, compose, told, who } from '@news/__tests__/utils/gate-compose'
import { rejecting } from './reader-fake'
import { claim, director, env, page, reading, reset, state } from './gate-fakes'

beforeEach(reset)

describe('a false sentence the second reader misses', () => {
  it.each([
    'Keiichiro Saito was detained by police.',
    'Keiichiro Saito was taken into custody for assault.',
    'Keiichiro Saito lost his life last week.',
    'Keiichiro Saito committed suicide.',
    'Keiichiro Saito was killed in a crash.',
    'Keiichiro Saito plagiarized the storyboard.',
    'Keiichiro Saito is the husband of Ken Abe.',
  ])('goes without "%s", whatever both say', async (extra) => {
    const paragraphs = [...page.paragraphs, extra]
    const body = `${who} ${told}. ${calm} ${extra}`
    const { isPublished, text } = await compose({ paragraphs, body })
    expect(text).not.toContain(extra)
    expect(isPublished).toBe(true)
  })

  it('waits whole when there is no article without it', async () => {
    const extra = 'Keiichiro Saito was detained by police.'
    const { isPublished, text, codes } = await compose({
      body: `${who} ${extra}`,
    })
    expect(isPublished).toBe(false)
    expect(text).toContain(extra)
    expect(codes).toContain('type')
    expect(reading).toHaveBeenCalled()
  })

  it.each([
    'Keiichiro Saito is no longer its director.',
    'Keiichiro Saito will not direct it.',
  ])('cuts "%s", whatever both say', async (extra) => {
    const paragraphs = [...page.paragraphs, 'Ken Abe also appears.']
    const body = `${who} ${told}. ${extra}`
    const { isPublished, text } = await compose({ paragraphs, body })
    expect(isPublished).toBe(true)
    expect(text).not.toContain(extra)
  })

  it('goes without one the page tells of somebody else', async () => {
    const paragraphs = [...page.paragraphs, 'Police accused Ken Abe of fraud.']
    const body = `${who} ${told}. ${calm} Keiichiro Saito was accused of fraud.`
    expect((await compose({ paragraphs, body })).text).not.toContain('fraud')
  })

  it('takes no word from the title', async () => {
    const work = 'Death Note'
    state.facts = {
      language: 'en',
      labelled: true,
      events: ['premiere'],
      eventWork: work,
      dated: [`premiere|2027-01-15|${work}`],
    }
    const { text } = await compose({
      paragraphs: page.paragraphs.map((text) =>
        text.replace(/Sousou no Frieren|Frieren/, work)
      ),
      claims: [{ ...claim, extras: { about: work } }, director],
      headline: `${work} premieres on January 15, 2027`,
      standfirst: `The premiere of ${work} is set for January 15, 2027.`,
      body: `${work} premieres on January 15, 2027. ${who} ${calm} Keiichiro Saito has died.`,
    })
    expect(state.decided).toEqual([])
    expect(text).not.toContain('has died')
  })

  it.each([
    'Keiichiro Saito leads the voice department and provides the music.',
    'Keiichiro Saito quarrelled with the crew.',
    'Keiichiro Saito directed Violet Evergarden.',
  ])('is cut when only the other reader rejects "%s"', async (extra) => {
    reading.mockImplementation(rejecting(extra, 2))
    const paragraphs = [
      ...page.paragraphs,
      'Ken Abe directed Violet Evergarden, and quarrelled with the crew.',
    ]
    const body = `${who} ${told}. ${calm} ${extra}`
    const { isPublished, text } = await compose({ paragraphs, body })
    expect(isPublished).toBe(true)
    expect(text).not.toContain(extra)
  })
})

describe('what stood beside a cut sentence', () => {
  it('goes with it when it names nobody', async () => {
    const music = 'Ken Abe worked on the music.'
    reading.mockImplementation(rejecting(music, 1))
    const paragraphs = [...page.paragraphs, 'Ken Abe worked on the sound.']
    const veteran = 'The veteran moved to Madrid.'
    const body = `${who} ${told}. ${calm} ${who} ${music} ${veteran}`
    const { text, isPublished } = await compose({ paragraphs, body })
    expect(text).not.toMatch(/Ken Abe|veteran/)
    expect(isPublished).toBe(true)
  })

  it('keeps a copied main claim, for a person to reword', async () => {
    env.NEWS_AUTO_PUBLISH = 'false'
    const copied =
      'Sousou no Frieren will premiere on January 15, 2027 on the Nippon TV network late at night.'
    const { isPublished, text, codes, composedBy } = await compose({
      paragraphs: [
        page.paragraphs[0],
        `${copied} Its director is Keiichiro Saito.`,
      ],
      standfirst: '',
      body: `${copied} Keiichiro Saito is the director. Keiichiro Saito directs Sousou no Frieren. ${who}`,
    })
    expect({ isPublished, composedBy }).toEqual({
      isPublished: false,
      composedBy: 'model',
    })
    expect(codes).toContain('flag')
    expect(text).toContain('Nippon')
  })
})
