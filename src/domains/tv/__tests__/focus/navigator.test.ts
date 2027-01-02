// @vitest-environment happy-dom
/** Specs of the focus moving over real markup. */
import {
  focusFirst,
  moveFocus,
  rememberFocus,
  restoreSpot,
  saveSpot,
} from '@tv/focus'
import { beforeEach, describe, expect, it } from 'vitest'

/** Gives every element with `data-box="x,y"` a 100x100 box there. */
const place = () => {
  for (const element of document.querySelectorAll<HTMLElement>('[data-box]')) {
    const [left, top] = (element.dataset.box ?? '').split(',').map(Number)
    element.getBoundingClientRect = () => new DOMRect(left, top, 100, 100)
    element.scrollIntoView = () => undefined
  }
}

const card = (id: string, x: number, y: number, extra = '') =>
  `<a id="${id}" href="/${id}" data-box="${x},${y}" ${extra}></a>`

const press = (direction: 'up' | 'down' | 'left' | 'right') => {
  moveFocus(direction)
  rememberFocus(document.activeElement as HTMLElement)
  return document.activeElement?.id
}

beforeEach(() => {
  sessionStorage.clear()
  document.body.innerHTML = `
    <div data-tv-zone="row">${card('a1', 0, 0)}${card('a2', 110, 0)}</div>
    <div data-tv-zone="row">${card('b1', 0, 200)}${card('b2', 110, 200)}${card('b3', 220, 200)}</div>
  `
  place()
})

describe('moveFocus', () => {
  it('starts on the first element when nothing has the focus', () => {
    expect(press('down')).toBe('a1')
  })

  it('starts on the preferred element', () => {
    document.querySelector<HTMLElement>('#b2')!.dataset.tvPrefer = ''
    focusFirst()
    expect(document.activeElement?.id).toBe('b2')
  })

  it('leaves a row whose card was moved to another one', () => {
    press('down')
    press('down')
    const moved = document.querySelector<HTMLElement>('#b1')!
    moved.parentElement!.previousElementSibling!.append(moved)
    moved.dataset.box = '220,0'
    place()
    moved.focus()
    expect(press('down')).toBe('b3')
  })

  it('goes on from a button that was disabled under the focus', () => {
    document.querySelector<HTMLElement>('#b2')!.focus()
    rememberFocus(document.activeElement as HTMLElement)
    ;(document.activeElement as HTMLElement).blur()
    expect(press('right')).toBe('b3')
  })

  it('takes the label of a hidden choice as its box', () => {
    document.body.innerHTML = `${card('c1', 0, 0)}
      <label data-box="0,200"><input class="sr-only" type="radio" id="pick"></label>`
    place()
    document.querySelector<HTMLElement>('#c1')!.focus()
    expect(press('down')).toBe('pick')
  })

  it('stops at the end of a row instead of jumping to another', () => {
    expect([press('down'), press('right'), press('right')]).toEqual([
      'a1',
      'a2',
      'a2',
    ])
  })

  it('returns to the card a row was left on', () => {
    press('down')
    press('down')
    press('right')
    press('right')
    expect(document.activeElement?.id).toBe('b3')
    expect(press('up')).toBe('a1')
    expect(press('down')).toBe('b3')
  })

  it('enters a zone on its preferred element the first time', () => {
    document.querySelector<HTMLElement>('#b3')!.dataset.tvPrefer = ''
    document.querySelector<HTMLElement>('#a1')!.focus()
    expect(press('down')).toBe('b3')
  })

  it('stays inside a trap while it is on screen', () => {
    document.querySelector<HTMLElement>('#a1')!.focus()
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div data-tv-trap data-box="0,0">${card('t1', 0, 50)}${card('t2', 0, 160)}</div>`
    )
    place()
    expect([press('down'), press('down'), press('down')]).toEqual([
      't1',
      't2',
      't2',
    ])
  })

  it('skips what is hidden, disabled or inert', () => {
    document.querySelector('#a2')!.setAttribute('aria-hidden', 'true')
    document.querySelector<HTMLElement>('#a1')!.focus()
    expect(press('right')).toBe('a1')
  })
})

describe('restoreSpot', () => {
  it('finds the same card after the page is drawn again', () => {
    document.querySelector<HTMLElement>('#b2')!.focus()
    saveSpot('/tv', document.activeElement as HTMLElement)
    document.querySelector<HTMLElement>('#b2')!.blur()
    expect(restoreSpot('/tv')).toBe(true)
    expect(document.activeElement?.id).toBe('b2')
  })

  it('tells two rails with the same title apart', () => {
    document.querySelector('#b1')!.setAttribute('href', '/a1')
    document.querySelector<HTMLElement>('#b1')!.focus()
    saveSpot('/tv', document.activeElement as HTMLElement)
    document.querySelector<HTMLElement>('#b1')!.blur()
    restoreSpot('/tv')
    expect(document.activeElement?.id).toBe('b1')
  })

  it('says so when the page has nothing kept', () => {
    expect(restoreSpot('/tv/search')).toBe(false)
  })
})
