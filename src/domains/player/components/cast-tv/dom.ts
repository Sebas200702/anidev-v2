/**
 * Writes into the `data-tv-*` nodes. Text only goes in as `textContent`: it
 * comes from another device.
 *
 * @module domains/player/components/cast-tv/dom
 */
import { setPictureSource } from '@components/picture/client'

export const clock = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

export const each = (name: string, apply: (node: HTMLElement) => void) =>
  document.querySelectorAll<HTMLElement>(`[data-tv-${name}]`).forEach(apply)

export const text = (name: string, value: string) =>
  each(name, (node) => {
    if (node.textContent !== value) node.textContent = value
  })

export const show = (name: string, isShown: boolean) =>
  each(name, (node) => {
    node.hidden = !isShown
  })

export const source = (name: string, url = '') =>
  each(name, (node) => {
    if (node.getAttribute('src') !== url) setPictureSource(node, url)
    node.hidden = !url
  })

export const width = (name: string, ratio: number) =>
  each(name, (node) => {
    node.style.width = `${Math.min(Math.max(ratio, 0), 1) * 100}%`
  })
