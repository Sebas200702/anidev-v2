/**
 * Local edits of the form: blocks, the template text and artwork limits.
 *
 * @module domains/news/components/review-form/edits
 */
import { toast } from '@components/toaster'

const MAX_INLINE = 2

export const addBlock = (form: HTMLFormElement, type: string, text = '') => {
  const list = form.querySelector('[data-blocks]')
  const model = form.querySelector<HTMLTemplateElement>(
    `template[data-new="${type}"]`
  )
  const block = model?.content.firstElementChild?.cloneNode(true)
  if (!list || !(block instanceof HTMLElement)) return
  const area = block.querySelector('textarea')
  if (area) area.value = text
  list.append(block)
  return area
}

export const removeBlock = (button: Element) => {
  const block = button.closest<HTMLElement>('[data-block]')
  if (!block) return
  const { parentElement, nextElementSibling } = block
  block.remove()
  toast({
    kind: 'removed',
    title: 'Block removed',
    action: {
      label: 'Undo',
      run: () => parentElement?.insertBefore(block, nextElementSibling),
    },
  })
}

export const applyTemplate = (form: HTMLFormElement, button: HTMLElement) => {
  const template = JSON.parse(button.dataset.template ?? 'null') as {
    title: string
    standfirst: string
    blocks: { type: string; text: string }[]
  } | null
  if (!template) return
  for (const name of ['title', 'standfirst'] as const) {
    const field = form.querySelector<HTMLTextAreaElement>(`[name="${name}"]`)
    if (field) field.value = template[name]
  }
  form.querySelector('[data-blocks]')?.replaceChildren()
  for (const { type, text } of template.blocks) addBlock(form, type, text)
}

/** Another entry has other images; two go between paragraphs at most. */
export const onChoice = (form: HTMLFormElement, input: HTMLInputElement) => {
  if (input.name === 'entry') {
    const art = form.querySelector<HTMLFieldSetElement>('[data-artwork]')
    if (art) {
      for (const box of art.querySelectorAll('input')) box.checked = false
      art.disabled = true
    }
  }
  if (input.name !== 'inline' || !input.checked) return
  const chosen = form.querySelectorAll('[name="inline"]:checked')
  if (chosen.length <= MAX_INLINE) return
  input.checked = false
  toast({ kind: 'info', title: 'Two images between paragraphs at most' })
}
