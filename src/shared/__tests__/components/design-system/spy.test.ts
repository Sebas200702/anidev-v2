/** @vitest-environment happy-dom */
import { afterEach, expect, it, vi } from 'vitest'
import { spyRail } from '@components/design-system/spy'

let report: (entries: unknown[]) => void = () => {}
const disconnect = vi.fn()

vi.stubGlobal(
  'IntersectionObserver',
  class {
    constructor(callback: (entries: unknown[]) => void) {
      report = callback
    }
    observe() {}
    disconnect = disconnect
  }
)

afterEach(() => {
  document.body.innerHTML = ''
})

const current = () =>
  document.querySelector('[aria-current="location"]')?.getAttribute('href')

it('marks the topmost section in view and stops on dispose', () => {
  document.body.innerHTML = `<ol data-ds-rail><a href="#color"></a>
    <a href="#type"></a></ol><section id="color"></section>
    <section id="type"></section>`
  const dispose = spyRail()
  const section = (id: string) => document.getElementById(id)
  report([{ target: section('type'), isIntersecting: true }])
  expect(current()).toBe('#type')
  report([{ target: section('color'), isIntersecting: true }])
  expect(current()).toBe('#color')
  report([{ target: section('color'), isIntersecting: false }])
  report([{ target: section('type'), isIntersecting: false }])
  expect(current()).toBe('#type')
  dispose?.()
  expect(disconnect).toHaveBeenCalled()
})

it('does nothing without a rail', () => {
  expect(spyRail()).toBeUndefined()
})
