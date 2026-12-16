// @vitest-environment happy-dom
/**
 * Unit tests for the shared modal client script.
 *
 * @module shared/__tests__/components/modal-script
 */
import { initModals, openModal } from '@components/modal/script'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const root = document.documentElement

const stubDialog = () => {
  const proto = HTMLDialogElement.prototype
  proto.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  })
  proto.close = vi.fn(function (this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  })
}

const getDialog = (id: string) =>
  document.getElementById(id) as HTMLDialogElement

const click = (target: Element) =>
  target.dispatchEvent(new MouseEvent('click', { bubbles: true }))

beforeAll(() => {
  stubDialog()
  initModals()
  initModals()
})

beforeEach(() => {
  root.classList.remove('overflow-hidden')
  document.body.innerHTML = `
    <button id="opener" data-modal-open="one">Open</button>
    <button id="ghost" data-modal-open="missing">Ghost</button>
    <button id="plain">Plain</button>
    <dialog id="one" data-modal>
      <p id="content">Body</p>
      <button id="closer" data-modal-close>Close</button>
    </dialog>
    <dialog id="two" data-modal></dialog>
    <dialog id="other"></dialog>
  `
})

describe('openModal', () => {
  it('shows the dialog and locks the page scroll', () => {
    openModal(getDialog('one'))
    expect(getDialog('one').open).toBe(true)
    expect(root.classList.contains('overflow-hidden')).toBe(true)
  })

  it('leaves an already open dialog alone', () => {
    const dialog = getDialog('one')
    dialog.setAttribute('open', '')
    const calls = vi.mocked(dialog.showModal).mock.calls.length
    openModal(dialog)
    expect(vi.mocked(dialog.showModal).mock.calls).toHaveLength(calls)
    expect(root.classList.contains('overflow-hidden')).toBe(false)
  })
})

describe('initModals', () => {
  it('opens the modal its opener names', () => {
    click(document.getElementById('opener') as Element)
    expect(getDialog('one').open).toBe(true)
  })

  it('ignores openers of unknown ids and unrelated clicks', () => {
    click(document.getElementById('ghost') as Element)
    click(document.getElementById('plain') as Element)
    document.dispatchEvent(new MouseEvent('click'))
    expect(getDialog('one').open).toBe(false)
  })

  it('closes on a close button and on the backdrop, then unlocks', () => {
    openModal(getDialog('one'))
    click(document.getElementById('content') as Element)
    expect(getDialog('one').open).toBe(true)
    click(document.getElementById('closer') as Element)
    expect(getDialog('one').open).toBe(false)
    expect(root.classList.contains('overflow-hidden')).toBe(false)
    openModal(getDialog('one'))
    click(getDialog('one'))
    expect(getDialog('one').open).toBe(false)
  })

  it('keeps the lock while another modal is still open', () => {
    openModal(getDialog('one'))
    openModal(getDialog('two'))
    getDialog('one').close()
    expect(root.classList.contains('overflow-hidden')).toBe(true)
    getDialog('two').close()
    expect(root.classList.contains('overflow-hidden')).toBe(false)
  })

  it('ignores close events of foreign dialogs and non-elements', () => {
    root.classList.add('overflow-hidden')
    const other = getDialog('other')
    other.setAttribute('open', '')
    other.close()
    document.dispatchEvent(new Event('close'))
    expect(root.classList.contains('overflow-hidden')).toBe(true)
  })

  it('closes every open modal before a page swap', () => {
    openModal(getDialog('one'))
    document.dispatchEvent(new Event('astro:before-swap'))
    expect(getDialog('one').open).toBe(false)
    expect(getDialog('two').open).toBe(false)
    expect(root.classList.contains('overflow-hidden')).toBe(false)
  })
})
