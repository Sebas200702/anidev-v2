// @vitest-environment happy-dom
import { initOpenRooms } from '@party/components/open-rooms/script'
import { syncCreateGate } from '@party/components/create-room/gate'
import { afterEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({ isGuest: true }))
vi.mock('@party/utils/watch-visitor', () => ({
  watchVisitor: (apply: (isGuest: boolean) => void) => apply(m.isGuest),
}))

const hrefs = () =>
  [...document.querySelectorAll('a')].map((a) => a.getAttribute('href'))

const rooms = () => {
  document.body.innerHTML = `<section id="rooms"><ul>
    <li data-room-code="ABCDEFGH">
      <a href="/party/ABCDEFGH">Club</a><a href="/party/ABCDEFGH"></a>
    </li></ul></section>`
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('initOpenRooms', () => {
  it('sends a guest through creating an account', () => {
    m.isGuest = true
    rooms()
    initOpenRooms()
    const way = '/register?callbackURL=%2Fparty%2FABCDEFGH'
    expect(hrefs()).toEqual([way, way])
  })

  it('takes an account straight into the room', () => {
    m.isGuest = true
    rooms()
    initOpenRooms()
    m.isGuest = false
    initOpenRooms()
    expect(hrefs()).toEqual(['/party/ABCDEFGH', '/party/ABCDEFGH'])
  })
})

describe('syncCreateGate', () => {
  const gate = () => {
    document.body.innerHTML = `<dialog><div data-room-sign-in hidden></div>
      <form data-create-room></form></dialog>`
    return {
      form: document.querySelector('form') as HTMLFormElement,
      signIn: document.querySelector('[data-room-sign-in]') as HTMLElement,
    }
  }

  it('asks a guest to sign in instead of showing the form', () => {
    m.isGuest = true
    const { form, signIn } = gate()
    syncCreateGate(form)
    expect([form.hidden, signIn.hidden]).toEqual([true, false])
  })

  it('shows the form to an account', () => {
    m.isGuest = false
    const { form, signIn } = gate()
    syncCreateGate(form)
    expect([form.hidden, signIn.hidden]).toEqual([false, true])
  })
})
