import { PARTY_PERMISSIONS } from '@party/constants'

const radios = (name: string, values: string[], checked?: string) =>
  values
    .map(
      (v) =>
        `<input type="radio" name="${name}" value="${v}"${v === checked ? ' checked' : ''}>`
    )
    .join('')

export const mount = () => {
  const table = PARTY_PERMISSIONS.map((name) =>
    radios(`listener.${name}`, ['block', 'ask', 'allow'], 'ask')
  ).join('')
  document.body.innerHTML = `<dialog id="create-party-room">
    <form data-create-room>
      <div data-field="name"><input name="name" value="Club"><p data-field-error></p></div>
      <div data-field="password"><input name="password" value=""><p data-field-error></p></div>
      ${radios('accessType', ['public', 'password'], 'public')}
      <div data-password-field hidden></div>
      ${radios('preset', ['watch', 'ask', 'bring', 'open'], 'ask')}
      ${table}
      <input type="checkbox" name="bringQueue">
      <p data-create-error hidden></p>
      <button type="submit">Open</button>
    </form></dialog>`
  return {
    form: document.querySelector('form') as HTMLFormElement,
    dialog: document.querySelector('dialog') as HTMLDialogElement,
  }
}
export const pick = (form: HTMLFormElement, name: string, value: string) => {
  const input = form.querySelector<HTMLInputElement>(
    `input[name="${name}"][value="${value}"]`
  ) as HTMLInputElement
  input.checked = true
  input.dispatchEvent(new Event('change', { bubbles: true }))
}
export const checked = (form: HTMLFormElement, name: string) =>
  form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value
export const submit = async (form: HTMLFormElement) => {
  form.dispatchEvent(new Event('submit', { cancelable: true }))
  await new Promise((resolve) => setTimeout(resolve, 0))
}
export const text = (selector: string) =>
  document.querySelector<HTMLElement>(selector) as HTMLElement
