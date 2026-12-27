/**
 * The form as the JSON the routes take.
 *
 * @module domains/news/components/review-form/content
 */
const value = (form: HTMLFormElement, name: string) =>
  form.querySelector<HTMLTextAreaElement>(`[name="${name}"]`)?.value ?? ''

const checked = (form: HTMLFormElement, name: string) =>
  [...form.querySelectorAll<HTMLInputElement>(`[name="${name}"]:checked`)].map(
    (input) => input.value
  )

const entryOf = (raw: string | undefined) => {
  const [type, id] = raw?.split(':') ?? []
  return type && id ? { type, id: Number(id) } : null
}

export const readContent = (form: HTMLFormElement) => ({
  title: value(form, 'title').trim(),
  standfirst: value(form, 'standfirst').trim(),
  blocks: [...form.querySelectorAll<HTMLElement>('[data-block]')].flatMap(
    (block) => {
      const text = block.querySelector('textarea')?.value.trim() ?? ''
      const { block: type, from } = block.dataset
      const origin = from ? { from: Number(from) } : {}
      return text ? [{ type, text, ...origin }] : []
    }
  ),
  note: value(form, 'note').trim(),
  keepTrailer:
    form.querySelector<HTMLInputElement>('[name="trailer"]')?.checked ?? false,
  entry: entryOf(checked(form, 'entry')[0]),
  opening: Number(checked(form, 'opening')[0]) || null,
  inline: checked(form, 'inline').map(Number),
  version: form.dataset.version ?? '',
})
