// @vitest-environment happy-dom
import { ChatBox } from '@party/components/ChatTab/ChatBox'
import { sayInRoom } from '@party/session'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, press, unmountAll } from './ui-support'

vi.mock('@config/env')
vi.mock('@party/session', async () =>
  (await import('./ui-support')).sessionMock()
)

const say = vi.mocked(sayInRoom)

beforeEach(() => vi.clearAllMocks())
afterEach(unmountAll)

const type = async (host: HTMLElement, value: string) => {
  const input = host.querySelector('input') as HTMLInputElement
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value'
  )?.set
  await act(async () => {
    setter?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}
const submit = (host: HTMLElement) =>
  act(async () => {
    host
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  })

describe('ChatBox', () => {
  it('cannot send nothing', async () => {
    const host = await mount(<ChatBox />)
    const send = host.querySelector('button') as HTMLButtonElement
    expect(send.disabled).toBe(true)
    await type(host, '   ')
    expect(send.disabled).toBe(true)
    await submit(host)
    expect(say).not.toHaveBeenCalled()
  })

  it('sends the trimmed text and clears the box', async () => {
    say.mockResolvedValue({ isOk: true, status: 200 } as never)
    const host = await mount(<ChatBox />)
    await type(host, '  hello  ')
    await press(host.querySelector('button'))
    await submit(host)
    expect(say).toHaveBeenCalledWith('hello')
    expect(host.querySelector('input')?.value).toBe('')
    expect(host.querySelector('[role=alert]')?.textContent).toBe('')
  })

  it('keeps the text and asks to slow down on 429', async () => {
    say.mockResolvedValue({ isOk: false, status: 429 } as never)
    const host = await mount(<ChatBox />)
    await type(host, 'hi')
    await submit(host)
    expect(host.querySelector('[role=alert]')?.textContent).toBe(
      'Slow down a little.'
    )
    expect(host.querySelector('input')?.value).toBe('hi')
  })

  it('says it was not sent on any other failure, then recovers', async () => {
    say.mockResolvedValueOnce({ isOk: false, status: 500 } as never)
    say.mockResolvedValueOnce({ isOk: true, status: 200 } as never)
    const host = await mount(<ChatBox />)
    await type(host, 'hi')
    await submit(host)
    expect(host.querySelector('[role=alert]')?.textContent).toBe(
      'That was not sent. Try again.'
    )
    await submit(host)
    expect(host.querySelector('[role=alert]')?.textContent).toBe('')
  })

  it('ignores a second send while one is in flight', async () => {
    let finish: (value: never) => void = () => {}
    say.mockReturnValue(new Promise((resolve) => (finish = resolve)) as never)
    const host = await mount(<ChatBox />)
    await type(host, 'hi')
    await submit(host)
    await submit(host)
    expect(say).toHaveBeenCalledTimes(1)
    await act(async () => finish({ isOk: true, status: 200 } as never))
  })
})
