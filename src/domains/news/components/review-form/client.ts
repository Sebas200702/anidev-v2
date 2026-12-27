/**
 * Wires the review form. Nothing is sent without a button press, and a refused
 * save leaves every field as typed.
 *
 * @module domains/news/components/review-form/client
 */
import { type Action, run } from './actions'
import { addBlock, applyTemplate, onChoice, removeBlock } from './edits'

let dirty = false

const warn = (event: BeforeUnloadEvent) => {
  if (dirty && document.querySelector('[data-review-form]')) {
    event.preventDefault()
  }
}

const click = async (form: HTMLFormElement, button: HTMLButtonElement) => {
  const { action, add, remove, useTemplate: template } = button.dataset
  if (add) return addBlock(form, add)?.focus()
  if (remove !== undefined) {
    dirty = true
    return removeBlock(button)
  }
  if (template !== undefined) {
    dirty = true
    return applyTemplate(form, button)
  }
  if (!action) return
  const wasDirty = dirty
  button.disabled = true
  // The reload after a success must not be stopped by the warning.
  dirty = false
  const isDone = await run(form, action as Action, button, wasDirty)
  if (!isDone) dirty = wasDirty
  button.disabled = false
}

const bind = () => {
  const form = document.querySelector<HTMLFormElement>('[data-review-form]')
  if (!form || form.dataset.bound) return
  form.dataset.bound = 'true'
  dirty = false
  form.addEventListener('submit', (event) => event.preventDefault())
  form.addEventListener('input', () => {
    dirty = true
  })
  form.addEventListener('change', (event) => {
    dirty = true
    onChoice(form, event.target as HTMLInputElement)
  })
  form.addEventListener('click', (event) => {
    const button = (event.target as Element).closest('button')
    if (button) void click(form, button)
  })
}

window.addEventListener('beforeunload', warn)
document.addEventListener('astro:page-load', bind)
bind()
