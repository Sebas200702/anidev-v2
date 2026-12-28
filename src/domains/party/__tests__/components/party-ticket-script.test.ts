// @vitest-environment happy-dom
/**
 * Printing the ticket and opening the create dialog with it.
 *
 * @module domains/party/__tests__/components/party-ticket-script
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const openModal = vi.hoisted(() => vi.fn())
vi.mock('@components/modal', () => ({ openModal }))

import { initPartyTicket } from '@party/components/party-ticket/script'

const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector(selector) as T

beforeEach(() => {
  openModal.mockReset()
  document.body.innerHTML = `
    <form data-party-ticket data-modal="create">
      <input type="radio" name="ticket" value="song" data-path="/music/7" data-title="Guren" data-detail="Linked Horizon">
      <p data-ticket-status></p>
      <a href="/login" data-ticket-create>Create the room</a>
    </form>
    <dialog id="create"><form data-create-room><input name="name" value=""></form></dialog>`
  initPartyTicket($('[data-party-ticket]'))
})

const pick = () => {
  const radio = $<HTMLInputElement>('input[value="song"]')
  radio.checked = true
  radio.dispatchEvent(new Event('change', { bubbles: true }))
}

describe('initPartyTicket', () => {
  it('waits for a pick before opening the dialog', () => {
    const create = $('[data-ticket-create]')
    expect(create.getAttribute('aria-disabled')).toBe('true')
    create.click()
    expect(openModal).not.toHaveBeenCalled()
  })

  it('announces the printed ticket and hands its page to the form', () => {
    pick()
    expect($('[data-ticket-status]').textContent).toBe(
      'Ticket printed: Guren, Linked Horizon.'
    )
    $('[data-ticket-create]').click()
    expect(openModal).toHaveBeenCalledWith($('#create'))
    expect($('[data-create-room]').dataset.startPath).toBe('/music/7')
    expect($<HTMLInputElement>('[name="name"]').value).toBe('Guren')

    $('#create').dispatchEvent(new Event('close'))
    expect($('[data-create-room]').dataset.startPath).toBeUndefined()
  })
})
