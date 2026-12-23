// @vitest-environment happy-dom
import { ConfirmButton } from '@party/components/ConfirmButton'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { advance, mount, press, unmountAll } from './ui-support'

vi.mock('@config/env')

const render = (look?: 'secondary' | 'ghost' | 'danger') => {
  const onConfirm = vi.fn()
  return mount(
    <ConfirmButton
      icon={<i data-icon />}
      label="Remove"
      question="Sure?"
      onConfirm={onConfirm}
      look={look}
    />
  ).then((host) => ({ host, onConfirm }))
}

beforeEach(() => vi.useFakeTimers())
afterEach(async () => {
  vi.useRealTimers()
  await unmountAll()
})

describe('ConfirmButton', () => {
  it('asks on the first press and confirms on the second', async () => {
    const { host, onConfirm } = await render()
    const button = host.querySelector('button')
    await press(button)
    expect(onConfirm).not.toHaveBeenCalled()
    expect(button?.textContent).toBe('Sure?')
    expect(button?.className).toContain('button-destructive')
    await press(button)
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(button?.textContent).toBe('Remove')
  })

  it('goes back to the label when nobody answers', async () => {
    const { host, onConfirm } = await render()
    const button = host.querySelector('button')
    await press(button)
    await advance(4100)
    expect(button?.textContent).toBe('Remove')
    await press(button)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it.each([
    ['secondary', 'button-secondary'],
    ['danger', 'text-danger-soft!'],
    [undefined, 'button-ghost'],
  ] as const)('looks %s when idle', async (look, css) => {
    const { host } = await render(look)
    expect(host.querySelector('button')?.className).toContain(css)
    expect(host.querySelector('[data-icon]')).not.toBeNull()
  })
})
