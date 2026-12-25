/**
 * Test scaffolding for the toaster: its server markup and top-layer stubs.
 *
 * @module shared/__tests__/components/toaster/support
 */
import { vi } from 'vitest'

/** The hooks `toaster.astro` renders. */
export const shellMarkup = `
  <div data-toaster>
    <div data-toaster-host>
      <p data-toaster-polite></p>
      <p data-toaster-assertive></p>
      <div data-toaster-list popover="manual"></div>
    </div>
    ${['check', 'trash', 'add', 'info', 'alert', 'spinner', 'link', 'close']
      .map(
        (name) => `<template data-toast-icon="${name}"><svg></svg></template>`
      )
      .join('')}
  </div>`

export const stubTopLayer = () => {
  HTMLElement.prototype.showPopover = vi.fn()
  HTMLElement.prototype.hidePopover = vi.fn()
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement
  ) {
    this.setAttribute('open', '')
  })
  // happy-dom has no `:modal`; every dialog opened here is one.
  const matches = HTMLDialogElement.prototype.matches
  HTMLDialogElement.prototype.matches = function (
    this: HTMLDialogElement,
    selector: string
  ) {
    return selector === ':modal' ? this.open : matches.call(this, selector)
  } as typeof matches
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  })
}
