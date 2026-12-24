/**
 * Keyboard shortcut map of the episode player (E12).
 *
 * @module domains/player/engines/episode/shortcuts/util
 * @remarks
 * Pure: maps a key event to an action. Shortcuts only apply while the player
 * or the shell has focus, or nothing has on a player page, and never inside
 * text inputs; a control that owns a
 * key (the Space of a focused button, the arrows of a slider) keeps it.
 */
import { SEEK_SHORT_SECONDS, VOLUME_STEP } from '@player/constants'
import { DEFAULT_CONTROLS } from '@player/default-extras'
import type { ControlsPrefs } from '@player/types'
import { findByKey } from './keys'

/** What a shortcut asks the player to do. */
export type ShortcutAction =
  | { type: 'toggle' }
  | { type: 'seek-by'; seconds: number }
  | { type: 'seek-percent'; percent: number }
  | { type: 'volume-by'; delta: number }
  | { type: 'rate-by'; direction: 1 | -1 }
  | { type: 'mute' }
  | { type: 'fullscreen' }
  | { type: 'pip' }
  | { type: 'subtitles' }
  | { type: 'next' }
  | { type: 'previous' }
  | { type: 'skip' }

/** The parts of a `KeyboardEvent` the map reads. */
export interface KeyLike {
  key: string
  shiftKey: boolean
  ctrlKey: boolean
  altKey: boolean
  metaKey: boolean
  defaultPrevented?: boolean
  target: unknown
}

interface TargetLike {
  tagName?: string
  isContentEditable?: boolean
  getAttribute?: (name: string) => string | null
  closest?: (selector: string) => unknown
  querySelector?: (selector: string) => unknown
  ownerDocument?: { fullscreenElement?: unknown } | null
}

const EDITABLE = new Set(['INPUT', 'TEXTAREA', 'SELECT'])
const OWNS_SPACE = new Set(['BUTTON', 'A', 'SUMMARY'])
const OWNING_ROLES = new Set([
  'button',
  'slider',
  'menuitem',
  'menuitemradio',
  'tab',
])

/** Marker of the regions that count as "the player has focus". */
const PLAYER_REGION_SELECTOR = '[data-player-region]'

/** Text inputs and editable content swallow every shortcut. */
const isEditableTarget = (target: unknown): boolean => {
  const element = target as TargetLike | null
  return Boolean(
    element &&
      (EDITABLE.has(element.tagName ?? '') || element.isContentEditable)
  )
}

/** Keys that scroll the page while nothing has the focus. */
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown'])

/**
 * Nothing has the focus on a page made of a player (just opened, or back from
 * fullscreen): its keys work there too, but the arrows that scroll the page.
 */
const isIdleOnPlayerPage = (target: TargetLike | null, key: string) =>
  target?.tagName === 'BODY' &&
  Boolean(target.querySelector?.('[data-player-dock]')) &&
  (!SCROLL_KEYS.has(key) || Boolean(target.ownerDocument?.fullscreenElement))

/** Whether the key is meant for the player. */
const isForPlayer = (target: unknown, key: string): boolean => {
  const element = target as TargetLike | null
  return (
    Boolean(element?.closest?.(PLAYER_REGION_SELECTOR)) ||
    isIdleOnPlayerPage(element, key)
  )
}

const ownsSpace = (target: unknown): boolean => {
  const element = target as TargetLike | null
  const role = element?.getAttribute?.('role') ?? ''
  return OWNS_SPACE.has(element?.tagName ?? '') || OWNING_ROLES.has(role)
}

const FIXED: Record<string, ShortcutAction> = {
  ArrowLeft: { type: 'seek-by', seconds: -SEEK_SHORT_SECONDS },
  ArrowRight: { type: 'seek-by', seconds: SEEK_SHORT_SECONDS },
  ArrowUp: { type: 'volume-by', delta: VOLUME_STEP },
  ArrowDown: { type: 'volume-by', delta: -VOLUME_STEP },
}

export const resolveShortcut = (
  event: KeyLike,
  controls: ControlsPrefs = DEFAULT_CONTROLS
): ShortcutAction | undefined => {
  if (!controls.hasShortcuts) return undefined
  if (event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented)
    return undefined
  if (isEditableTarget(event.target) || !isForPlayer(event.target, event.key))
    return undefined
  if (event.key === ' ')
    return ownsSpace(event.target) ? undefined : { type: 'toggle' }
  if (/^\d$/.test(event.key))
    return { type: 'seek-percent', percent: Number(event.key) * 10 }
  return FIXED[event.key] ?? findByKey(event.key, controls)
}

/**
 * Language the `C` key turns captions back on with.
 *
 * @remarks
 * The track of the chosen language option (`sub:es` selects `es`), not the
 * first track the server listed, so toggling captions off and on keeps the
 * language the viewer was watching.
 *
 * @param subtitles - Tracks of the episode
 * @param selectedKey - Key of the selected language option
 */
export const pickDefaultSubtitle = (
  subtitles: readonly { srcLang: string }[],
  selectedKey: string | null
): string | undefined => {
  const language = selectedKey?.split(':')[1]
  return (
    subtitles.find((track) => track.srcLang === language)?.srcLang ??
    subtitles[0]?.srcLang
  )
}
