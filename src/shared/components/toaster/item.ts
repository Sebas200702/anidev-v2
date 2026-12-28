/**
 * Builds the element of one toast. Text always goes in as text.
 *
 * @module shared/components/toaster/item
 */
import { readMessages } from '@shared/i18n/client'
import { format } from '@shared/i18n/messages'
import { KIND_ICONS } from './constants'
import { toasterEnglish } from './messages.en'
import * as css from './styles'
import type { ToastStore } from './store'
import type { ToastEntry, ToastIcon } from './types'

const element = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string
) => {
  const node = document.createElement(tag)
  node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

const button = (className: string, onClick: () => void, text?: string) => {
  const node = element('button', className, text)
  node.type = 'button'
  node.addEventListener('click', onClick)
  return node
}

const icon = (root: HTMLElement, name: ToastIcon | 'close') => {
  const template = root.querySelector<HTMLTemplateElement>(
    `template[data-toast-icon="${name}"]`
  )
  const svg = template?.content.firstElementChild?.cloneNode(true)
  if (!(svg instanceof SVGElement)) return ''
  svg.dataset.icon = name
  return svg
}

/** A countdown line that starts where the timer is now. */
export const createCountdownLine = (entry: ToastEntry, left: number) => {
  const line = element('span', css.COUNTDOWN)
  line.dataset.toastCountdown = ''
  line.setAttribute('aria-hidden', 'true')
  const duration = entry.duration ?? left
  line.style.animationDuration = `${duration}ms`
  line.style.animationDelay = `${left - duration}ms`
  return line
}

export const createToast = (
  root: HTMLElement,
  entry: ToastEntry,
  store: ToastStore
): HTMLElement => {
  const card = element('div', css.CARD)
  Object.assign(card.dataset, {
    toastId: entry.id,
    revision: String(entry.revision),
    kind: entry.kind,
  })
  const slot = element('div', `${css.SLOT} ${css.SLOT_INK[entry.kind]}`)
  if (entry.image) {
    const image = element('img', css.IMAGE)
    image.alt = ''
    image.src = entry.image
    slot.append(image)
  } else {
    slot.append(icon(root, entry.icon ?? KIND_ICONS[entry.kind]))
  }
  const body = element('div', css.BODY)
  body.append(element('p', css.TITLE, entry.title))
  if (entry.detail) body.append(element('p', css.DETAIL, entry.detail))
  const close = button(css.CLOSE, () => store.dismiss(entry.id))
  close.dataset.toastClose = ''
  const t = readMessages('toaster', toasterEnglish)
  close.setAttribute('aria-label', format(t.dismiss, { title: entry.title }))
  close.append(icon(root, 'close'))
  card.append(slot, body, close)
  if (entry.action) {
    const run = () => store.run(entry.id)
    const action = button(css.ACTION, run, entry.action.label)
    action.dataset.toastAction = ''
    card.append(action)
  }
  const left = store.remaining(entry.id)
  if (entry.action && left !== undefined) {
    card.append(createCountdownLine(entry, left))
  }
  return card
}
