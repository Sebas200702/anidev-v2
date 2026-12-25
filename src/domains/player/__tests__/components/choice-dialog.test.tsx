// @vitest-environment happy-dom
import { ChoiceDialog } from '@player/components/ChoiceDialog/ChoiceDialog'
import { answerChoice, askChoice } from '@player/services/ask-choice'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

let root: Root
let host: HTMLElement
const showModal = vi.fn(function (this: HTMLDialogElement) {
  this.setAttribute('open', '')
})

beforeEach(async () => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  HTMLDialogElement.prototype.showModal = showModal
  showModal.mockClear()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root.render(<ChoiceDialog />))
})
afterEach(async () => {
  await act(async () => answerChoice(null))
  await act(async () => root.unmount())
  host.remove()
})

const ask = async (description?: string) => {
  let answer: Promise<string | null> = Promise.resolve(null)
  await act(async () => {
    answer = askChoice({
      title: 'Leave?',
      description,
      choices: [
        { id: 'stay', label: 'Stay', isPrimary: true },
        { id: 'go', label: 'Go' },
        // Three ways: two fit the shared confirmation instead.
        { id: 'later', label: 'Later' },
      ],
    })
  })
  return { answer }
}
const button = (text: string) =>
  [...host.querySelectorAll('button')].find(
    (el) => el.textContent?.trim() === text
  ) as HTMLButtonElement

describe('ChoiceDialog', () => {
  it('renders nothing without a question', () => {
    expect(host.querySelector('dialog')).toBeNull()
  })

  it('shows the question modally and focuses the main choice', async () => {
    await ask('Really?')
    expect(host.querySelector('#choice-title')?.textContent).toBe('Leave?')
    expect(host.querySelector('#choice-hint')?.textContent).toBe('Really?')
    expect(showModal).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(button('Stay'))
  })

  it('leaves out the hint without a description', async () => {
    await ask()
    expect(host.querySelector('#choice-hint')).toBeNull()
    expect(
      host.querySelector('dialog')?.getAttribute('aria-describedby')
    ).toBeNull()
  })

  it('answers with the id of the chosen button', async () => {
    const { answer } = await ask()
    await act(async () => button('Go').click())
    expect(await answer).toBe('go')
    expect(host.querySelector('dialog')).toBeNull()
  })

  it('dismisses with Cancel', async () => {
    const { answer } = await ask()
    await act(async () => button('Cancel').click())
    expect(await answer).toBeNull()
  })

  it('dismisses with Escape without closing the dialog natively', async () => {
    const { answer } = await ask()
    const event = new Event('cancel', { cancelable: true })
    await act(async () => {
      host.querySelector('dialog')?.dispatchEvent(event)
    })
    expect(event.defaultPrevented).toBe(true)
    expect(await answer).toBeNull()
  })

  it('dismisses with a press on the backdrop only', async () => {
    const { answer } = await ask()
    const dialog = host.querySelector('dialog') as HTMLDialogElement
    await act(async () =>
      button('Stay').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    )
    // The press on a button answered, so the backdrop was not the target.
    expect(await answer).toBe('stay')
    const { answer: second } = await ask()
    const again = host.querySelector('dialog') as HTMLDialogElement
    expect(again).not.toBe(dialog)
    await act(async () =>
      again.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    )
    expect(await second).toBeNull()
  })
})
