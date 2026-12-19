// @vitest-environment happy-dom
/**
 * Unit tests for the shared modal client script and CSS scroll-lock.
 *
 * @module shared/__tests__/components/modal-script
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { initModals, openModal } from '@components/modal/script'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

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
  it('shows the dialog', () => {
    openModal(getDialog('one'))
    expect(getDialog('one').open).toBe(true)
  })

  it('leaves an already open dialog alone', () => {
    const dialog = getDialog('one')
    dialog.setAttribute('open', '')
    const calls = vi.mocked(dialog.showModal).mock.calls.length
    openModal(dialog)
    expect(vi.mocked(dialog.showModal).mock.calls).toHaveLength(calls)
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

  it('closes on a close button and on the backdrop', () => {
    openModal(getDialog('one'))
    click(document.getElementById('content') as Element)
    expect(getDialog('one').open).toBe(true)
    click(document.getElementById('closer') as Element)
    expect(getDialog('one').open).toBe(false)
    openModal(getDialog('one'))
    click(getDialog('one'))
    expect(getDialog('one').open).toBe(false)
  })

  it('closes every open modal before a page swap', () => {
    openModal(getDialog('one'))
    document.dispatchEvent(new Event('astro:before-swap'))
    expect(getDialog('one').open).toBe(false)
    expect(getDialog('two').open).toBe(false)
  })
})

describe('Modal CSS scroll-lock', () => {
  it('locks root scroll via html:has(dialog[data-modal][open])', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/shared/components/modal/modal.astro'),
      'utf8'
    )
    expect(source).toContain('html:has(dialog[data-modal][open])')
    expect(source).toContain('overflow: hidden;')
  })
})
