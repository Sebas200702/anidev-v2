/**
 * Client controller of `ShortcutsPanel`.
 *
 * @module domains/settings/components/shortcuts-panel/script
 */
import { readPrefs } from '@player/services/persistence'
import { formatKey } from '@player/utils/prefs-sections'
import { announce } from '@settings/components/settings-page/script'
import { writeSetting } from '@settings/utils/settings-store'
import { PANEL_DEFAULT_KEYS, type PanelAction } from './rows'

type Keys = Partial<Record<PanelAction, string>>

/** Keys with a fixed meaning, or that only change the next one. */
const RESERVED =
  /^(?:\d|Arrow\w+|Tab|Enter|Shift|Control|Alt|AltGraph|Meta|CapsLock|Dead|Process)$/

/** Gives a key to an action; whoever had it takes the old one. */
export const assignKey = (
  keys: Keys,
  action: PanelAction,
  key: string
): Keys => {
  const current = { ...PANEL_DEFAULT_KEYS, ...keys }
  const owner = (Object.keys(current) as PanelAction[]).find(
    (item) => current[item] === key
  )
  return {
    ...keys,
    ...(owner && owner !== action && { [owner]: current[action] }),
    [action]: key,
  }
}

/**
 * Wires the panel.
 *
 * @returns A disposer, or `undefined` on any other page
 */
export const initShortcutsPanel = (): (() => void) | undefined => {
  const root = document.querySelector<HTMLElement>('[data-shortcuts-panel]')
  if (!root) return
  const controller = new AbortController()
  const { signal } = controller
  const buttons = [...root.querySelectorAll<HTMLElement>('[data-shortcut]')]
  let listening: HTMLElement | undefined

  const draw = () => {
    const keys = { ...PANEL_DEFAULT_KEYS, ...readPrefs().controls.keys }
    for (const button of buttons) {
      delete button.dataset.listening
      button.textContent = formatKey(
        keys[button.dataset.shortcut as PanelAction]
      )
    }
    listening = undefined
  }

  const onClick = (event: MouseEvent) => {
    const button = (event.target as Element).closest<HTMLElement>(
      '[data-shortcut]'
    )
    draw()
    if (!button) return
    listening = button
    button.dataset.listening = ''
    button.textContent = 'Press a key'
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (!listening) return
    const { key } = event
    if (key === 'Tab') return draw()
    event.preventDefault()
    event.stopPropagation()
    if (key === 'Escape') return draw()
    if (event.ctrlKey || event.metaKey || RESERVED.test(key)) return
    writeSetting(
      'player.controls.keys',
      assignKey(
        readPrefs().controls.keys,
        listening.dataset.shortcut as PanelAction,
        key
      )
    )
    draw()
    announce('Saved')
  }

  document.addEventListener('click', onClick, { signal })
  document.addEventListener('keydown', onKeyDown, { signal, capture: true })
  window.addEventListener('storage', draw, { signal })
  draw()
  return () => controller.abort()
}
