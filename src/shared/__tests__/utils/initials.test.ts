/**
 * @module shared/__tests__/utils/initials
 */
import { describe, expect, it } from 'vitest'
import { getInitials } from '@utils/initials'
import { resolvePicture } from '@components/picture/model'

describe('getInitials', () => {
  it.each([
    ['Freddie Mercury', 'FM'],
    ['Mizuki, Nana', 'NM'],
    ['John Ronald Reuel Tolkien', 'JT'],
    ['Jean-Paul Sartre', 'JS'],
    ['Queen', 'Q'],
    ['I★Chu', 'IC'],
    ["μ's", 'Μ'],
    ['BUMP OF CHICKEN', 'BC'],
    ['水樹奈々', '水'],
    ['さユり', 'さ'],
    ['澤野 弘之', '澤'],
    ['9mm Parabellum Bullet', '9B'],
    ['22/7', '22'],
    ['Aimer (エメ)', 'A'],
    ['★★★', '★'],
    ['ØMI', 'Ø'],
    ['  ', ''],
  ])('%s → %s', (name, initials) => {
    expect(getInitials(name)).toBe(initials)
  })
})

describe('Picture with initials', () => {
  const props = { imageUrl: '/media/staff/1/poster/large', alt: '' }

  it('asks /media for no stand-in and draws no plate', () => {
    const view = resolvePicture({ ...props, initials: 'Mercury, Freddie' })
    expect(view.initials).toBe('FM')
    expect(view.src).toBe('/media/staff/1/poster/large?fallback=none')
    expect(view.figureClass).not.toContain('media-plate')
  })

  it('requests nothing without a picture', () => {
    const view = resolvePicture({ ...props, imageUrl: '', initials: 'Queen' })
    expect(view.src).toBeUndefined()
    expect(view.initials).toBe('Q')
  })

  it('leaves other pictures alone', () => {
    const view = resolvePicture(props)
    expect(view.initials).toBeUndefined()
    expect(view.src).toBe(props.imageUrl)
  })
})
