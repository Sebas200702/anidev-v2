import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { initShowcaseControls } from '@components/showcase/script'
import { FakeEventTarget } from '@shared/__tests__/components/helpers/fake-event-target'
import {
  SHOWCASE_DEBOUNCE_MS,
  SHOWCASE_FORM_ID,
} from '@components/showcase/constants'

const navigate = vi.hoisted(() => vi.fn())
vi.mock('astro:transitions/client', () => ({ navigate }))

class FakeForm extends FakeEventTarget {
  action: string | null = '/showcase'
  getAttribute = (name: string) => (name === 'action' ? this.action : null)
  steppers: { hidden: boolean }[] = []
  querySelectorAll = () => this.steppers
}

class FakeFormData {
  *[Symbol.iterator]() {
    yield ['component', 'button']
    yield ['label', 'a b']
  }
}

const mount = (form: FakeForm | null = new FakeForm()) => {
  vi.stubGlobal('HTMLFormElement', FakeForm)
  vi.stubGlobal('FormData', FakeFormData)
  const getElementById = vi.fn(() => form)
  vi.stubGlobal('document', { getElementById })
  return { form, getElementById }
}

beforeEach(() => {
  vi.useFakeTimers()
  navigate.mockClear()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('initShowcaseControls', () => {
  it('returns undefined when the controls form is absent', () => {
    const { getElementById } = mount(null)
    expect(initShowcaseControls()).toBeUndefined()
    expect(getElementById).toHaveBeenCalledWith(SHOWCASE_FORM_ID)
  })

  it('debounces input and navigates to the form URL', () => {
    const { form } = mount()
    initShowcaseControls()
    form?.emit('input')
    vi.advanceTimersByTime(SHOWCASE_DEBOUNCE_MS - 1)
    expect(navigate).not.toHaveBeenCalled()
    form?.emit('input')
    vi.advanceTimersByTime(SHOWCASE_DEBOUNCE_MS - 1)
    expect(navigate).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(navigate).toHaveBeenCalledOnce()
    expect(navigate).toHaveBeenCalledWith(
      '/showcase?component=button&label=a+b'
    )
  })

  it('navigates right away on change, replacing a pending input', () => {
    const { form } = mount()
    initShowcaseControls()
    form?.emit('input')
    form?.emit('change')
    vi.advanceTimersByTime(0)
    expect(navigate).toHaveBeenCalledOnce()
    vi.advanceTimersByTime(SHOWCASE_DEBOUNCE_MS)
    expect(navigate).toHaveBeenCalledOnce()
  })

  it('uses an empty path when the form has no action', () => {
    const { form } = mount()
    if (form) form.action = null
    initShowcaseControls()
    form?.emit('change')
    vi.advanceTimersByTime(0)
    expect(navigate).toHaveBeenCalledWith('?component=button&label=a+b')
  })

  it('reveals the steppers, which ship hidden', () => {
    const { form } = mount()
    const stepper = { hidden: true }
    if (form) form.steppers = [stepper]
    initShowcaseControls()
    expect(stepper.hidden).toBe(false)
  })

  it('destroy cancels the pending timer and removes listeners', () => {
    const { form } = mount()
    const handle = initShowcaseControls()
    form?.emit('input')
    handle?.destroy()
    vi.advanceTimersByTime(SHOWCASE_DEBOUNCE_MS * 2)
    expect(navigate).not.toHaveBeenCalled()
    expect(form?.listeners.get('input')?.size).toBe(0)
    expect(form?.listeners.get('change')?.size).toBe(0)
    expect(form?.listeners.get('click')?.size).toBe(0)
  })
})
