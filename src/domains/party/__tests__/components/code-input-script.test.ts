// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { initCodeInput } from '@party/components/code-input/script'

const mount = (value = '') => {
  document.body.innerHTML = `<div data-code-input><input maxlength="4" value="${value}" />
    ${['K', '7', 'M', 'X'].map((c) => `<span data-code-cell="${c}">${c}</span>`).join('')}</div>`
  return document.querySelector('input') as HTMLInputElement
}
const cells = () =>
  [...document.querySelectorAll<HTMLElement>('[data-code-cell]')].map(
    (cell) => `${cell.textContent}${'typed' in cell.dataset ? '*' : ''}`
  )
const type = (input: HTMLInputElement, value: string) => {
  input.value = value
  input.dispatchEvent(new Event('input'))
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('initCodeInput', () => {
  it('does nothing without the field', () => {
    expect(initCodeInput()).toBeUndefined()
  })

  it('writes each character in its cell, keeping the sample in the rest', () => {
    const input = mount()
    initCodeInput()
    type(input, 'ab')
    expect(cells()).toEqual(['A*', 'B*', 'M', 'X'])
    type(input, '')
    expect(cells()).toEqual(['K', '7', 'M', 'X'])
  })

  it('shows a value the page came back with and stops after cleanup', () => {
    const input = mount('Z9')
    const cleanup = initCodeInput()
    expect(cells()).toEqual(['Z*', '9*', 'M', 'X'])
    cleanup?.()
    type(input, 'AAAA')
    expect(cells()).toEqual(['Z*', '9*', 'M', 'X'])
  })
})
