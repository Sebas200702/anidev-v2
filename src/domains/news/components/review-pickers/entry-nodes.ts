/**
 * The elements of one search result, built with text only.
 *
 * @module domains/news/components/review-pickers/entry-nodes
 */
import { OPTION } from './constants'
import type { EntryOption } from './entry-options'

const node = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  ...children: (Node | string)[]
) => {
  const element = document.createElement(tag)
  element.className = className
  element.append(...children)
  return element
}

const picture = ({ image }: EntryOption, width: string) => {
  const frame = node('span', `${width} bg-surface aspect-2/3 flex-none`)
  if (image) {
    const img = node('img', 'size-full object-cover')
    img.src = image
    img.alt = ''
    frame.append(img)
  }
  return frame
}

const text = ({ name, meta }: EntryOption, size: string) =>
  node(
    'span',
    'flex min-w-0 flex-col',
    node('span', `font-heading font-bold wrap-anywhere ${size}`, name),
    node('span', 'text-on-surface-muted text-xs', meta)
  )

export const optionNode = (option: EntryOption) => {
  const input = node('input', 'sr-only')
  input.type = 'radio'
  input.name = 'entry'
  input.value = option.value
  return node('label', OPTION, input, picture(option, 'w-11'), text(option, ''))
}

/** The card on the page until Save reads the real one. */
export const previewNode = (option: EntryOption) => {
  const template = node('template', '')
  template.dataset.entryCard = option.value
  template.content.append(
    node(
      'div',
      'flex items-center gap-4',
      picture(option, 'w-24'),
      text(option, 'text-lg')
    )
  )
  return template
}
