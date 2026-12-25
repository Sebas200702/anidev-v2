/**
 * Keeps the toaster on top and usable: in the top layer, inside the open modal
 * or the fullscreen element (the browser makes the rest of the page inert) and
 * clear of the player's controls and the confirmation.
 *
 * @module shared/components/toaster/layer
 */
import { placeAroundMini } from './position'

export interface ToasterParts {
  root: HTMLElement
  host: HTMLElement
  list: HTMLElement
}

const PHONE = '(max-width: 767px)'

/** The open modal dialog the person can act in, if any. */
const topModal = () => {
  const modals = [
    ...document.querySelectorAll<HTMLDialogElement>('dialog[open]'),
  ].filter((dialog) => dialog.matches(':modal'))
  // A confirmation is always asked on top of whatever is open.
  return (
    modals.find((dialog) => dialog.hasAttribute('data-confirm-dialog')) ??
    modals.at(-1)
  )
}

/** A fullscreen element the toaster can live in (not a bare video). */
const fullscreenBox = (root: HTMLElement) => {
  const element = document.fullscreenElement
  if (!(element instanceof HTMLElement) || element.contains(root)) return
  return element.matches('video, iframe, canvas, img') ? undefined : element
}

const hide = (list: HTMLElement) => {
  if (!list.hasAttribute('data-open')) return
  list.removeAttribute('data-open')
  list.hidePopover?.()
}

const show = (list: HTMLElement) => {
  list.setAttribute('data-open', '')
  list.showPopover?.()
}

/** The control bar of a fullscreen player, else the mini player. */
const playerBar = () =>
  document.fullscreenElement?.querySelector('[data-fullscreen-bar]') ??
  document.querySelector('[data-mini-player]')

/** What the toasts must not cover: the open confirmation, else the player. */
const obstacle = (host: HTMLElement) => {
  const confirm = host.closest('[data-confirm-dialog]')
  if (confirm) return confirm.getBoundingClientRect()
  if (window.matchMedia(PHONE).matches) return
  return playerBar()?.getBoundingClientRect()
}

export const placeToaster = ({ host, list }: ToasterParts) => {
  const { bottom, right } = placeAroundMini(obstacle(host), {
    width: window.innerWidth,
    height: window.innerHeight,
  })
  list.style.bottom = bottom === undefined ? '' : `${bottom}px`
  list.style.right = right === undefined ? '' : `${right}px`
}

/**
 * Attaches and opens (or closes) the toaster.
 *
 * @returns Whether it was shown again, which restarts its animations
 */
export const dockToaster = (
  parts: ToasterParts,
  isEmpty: boolean,
  shouldRaise: boolean
): boolean => {
  const { root, host, list } = parts
  const above = isEmpty ? undefined : (topModal() ?? fullscreenBox(root))
  const target = above ?? root
  const moved = host.parentElement !== target
  if (moved) target.append(host)
  if (isEmpty) {
    hide(list)
    return false
  }
  const reshow = shouldRaise || moved
  const wasOpen = list.hasAttribute('data-open')
  if (reshow) hide(list)
  if (reshow || !wasOpen) show(list)
  placeToaster(parts)
  return reshow && wasOpen
}
