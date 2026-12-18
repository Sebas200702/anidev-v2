// @vitest-environment happy-dom
import { keepFormDraft } from '@utils/form-draft'
import { beforeEach, expect, it, vi } from 'vitest'

const render = () => {
  document.body.innerHTML = `<form>
    <input name="email" /><input name="password" type="password" />
    <input name="genre" type="checkbox" value="1" checked />
    <input name="genre" type="checkbox" value="2" />
  </form>`
  return document.querySelector('form') as HTMLFormElement
}
const get = (form: HTMLFormElement, name: string) =>
  form.querySelector(`[name="${name}"]`) as HTMLInputElement
const { signal } = new AbortController()

beforeEach(() => sessionStorage.clear())

it('brings the answers back after a reload, never the password', () => {
  const first = render()
  keepFormDraft(first, signal, 'u1')
  get(first, 'email').value = 'hana@example.com'
  get(first, 'password').value = 'secret'
  get(first, 'genre').checked = false
  first.dispatchEvent(new Event('input'))

  const reloaded = render()
  const onInput = vi.fn()
  reloaded.addEventListener('input', onInput)
  const draft = keepFormDraft(reloaded, signal, 'u1')
  expect(get(reloaded, 'email').value).toBe('hana@example.com')
  expect(get(reloaded, 'password').value).toBe('')
  expect(get(reloaded, 'genre').checked).toBe(false)
  expect(onInput).toHaveBeenCalled()
  expect(JSON.stringify(sessionStorage)).not.toContain('secret')

  draft.clear()
  const sent = render()
  keepFormDraft(sent, signal, 'u1')
  expect(get(sent, 'email').value).toBe('')
})

it('keeps the answers of each account apart', () => {
  const form = render()
  keepFormDraft(form, signal, 'u1')
  get(form, 'email').value = 'hana@example.com'
  form.dispatchEvent(new Event('input'))
  const other = render()
  keepFormDraft(other, signal, 'u2')
  expect(get(other, 'email').value).toBe('')
})

it('never saves or restores an input marked data-no-draft even when type becomes text', () => {
  const renderWithNoDraft = () => {
    document.body.innerHTML = `<form>
      <input name="email" />
      <input name="password" type="password" data-no-draft />
    </form>`
    return document.querySelector('form') as HTMLFormElement
  }

  const first = renderWithNoDraft()
  keepFormDraft(first, signal, 'u1')
  const password = get(first, 'password')
  password.type = 'text'
  password.value = 'revealed-secret'
  get(first, 'email').value = 'hana@example.com'
  first.dispatchEvent(new Event('input'))

  expect(JSON.stringify(sessionStorage)).not.toContain('revealed-secret')

  sessionStorage.setItem(
    `draft:${window.location.pathname}:u1`,
    JSON.stringify([
      ['email', 'hana@example.com'],
      ['password', 'injected-secret'],
    ])
  )
  const reloaded = renderWithNoDraft()
  get(reloaded, 'password').type = 'text'
  keepFormDraft(reloaded, signal, 'u1')
  expect(get(reloaded, 'email').value).toBe('hana@example.com')
  expect(get(reloaded, 'password').value).toBe('')
})
