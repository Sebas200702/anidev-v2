/**
 * The edited page as the JSON the save route takes. Plain text only.
 *
 * @module domains/news/components/review-screen/content
 */
/** A field is one line: a line break separates words, it does not join them. */
const text = (element: Element | null) => {
  const copy = element?.cloneNode(true) as Element | undefined
  for (const line of copy?.querySelectorAll('br') ?? []) line.replaceWith(' ')
  return copy?.textContent?.replace(/\s+/g, ' ').trim() ?? ''
}

const checked = (form: HTMLElement, name: string) =>
  [...form.querySelectorAll<HTMLInputElement>(`[name="${name}"]:checked`)].map(
    (input) => input.value
  )

const entryOf = (raw: string | undefined) => {
  const [type, id] = raw?.split(':') ?? []
  return type && id ? { type, id: Number(id) } : null
}

/** The items of a list share their block, one line each. */
const blocksOf = (form: HTMLElement) => {
  const lines = new Map<number, string[]>()
  for (const element of form.querySelectorAll<HTMLElement>('[data-from]')) {
    const from = Number(element.dataset.from)
    const line = text(element)
    if (line) lines.set(from, [...(lines.get(from) ?? []), line])
  }
  return [...lines].map(([from, all]) => ({ text: all.join('\n'), from }))
}

export const readContent = (form: HTMLElement) => ({
  title: text(form.querySelector('[data-field="title"]')),
  standfirst: text(form.querySelector('[data-field="standfirst"]')),
  blocks: blocksOf(form),
  entry: entryOf(checked(form, 'entry')[0]),
  opening: Number(checked(form, 'opening')[0]) || null,
  inline: checked(form, 'inline').map(Number),
  removed: checked(form, 'remove-section').map(Number),
  version: form.dataset.version ?? '',
})
