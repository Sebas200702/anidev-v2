/**
 * Keyboard shortcut map of the episode player (E12).
 *
 * @module domains/player/engines/episode/shortcuts/util
 * @remarks
 * Pure: maps a key event to an action. Shortcuts only apply while the player
 * or the shell has focus and never inside text inputs; a control that owns a
 * key (the Space of a focused button, the arrows of a slider) keeps it.
 */
import {
  SEEK_LONG_SECONDS,
  SEEK_SHORT_SECONDS,
  VOLUME_STEP,
} from '@player/constants'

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
export const PLAYER_REGION_SELECTOR = '[data-player-region]'

/** Text inputs and editable content swallow every shortcut. */
export const isEditableTarget = (target: unknown): boolean => {
  const element = target as TargetLike | null
  return Boolean(
    element &&
      (EDITABLE.has(element.tagName ?? '') || element.isContentEditable)
  )
}

/** Whether the event happened inside the player or the shell. */
export const isInPlayerRegion = (target: unknown): boolean =>
  Boolean((target as TargetLike | null)?.closest?.(PLAYER_REGION_SELECTOR))

const ownsSpace = (target: unknown): boolean => {
  const element = target as TargetLike | null
  const role = element?.getAttribute?.('role') ?? ''
  return OWNS_SPACE.has(element?.tagName ?? '') || OWNING_ROLES.has(role)
}

const SIMPLE: Record<string, ShortcutAction> = {
  k: { type: 'toggle' },
  j: { type: 'seek-by', seconds: -SEEK_LONG_SECONDS },
  l: { type: 'seek-by', seconds: SEEK_LONG_SECONDS },
  ArrowLeft: { type: 'seek-by', seconds: -SEEK_SHORT_SECONDS },
  ArrowRight: { type: 'seek-by', seconds: SEEK_SHORT_SECONDS },
  ArrowUp: { type: 'volume-by', delta: VOLUME_STEP },
  ArrowDown: { type: 'volume-by', delta: -VOLUME_STEP },
  m: { type: 'mute' },
  f: { type: 'fullscreen' },
  p: { type: 'pip' },
  c: { type: 'subtitles' },
  '<': { type: 'rate-by', direction: -1 },
  '>': { type: 'rate-by', direction: 1 },
  n: { type: 'next' },
  N: { type: 'previous' },
  s: { type: 'skip' },
}

/**
 * @returns The action for the event, or `undefined` when it is not ours
 * (modifier chords, inputs, outside the player, a control owns the key)
 */
export const resolveShortcut = (event: KeyLike): ShortcutAction | undefined => {
  if (event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented)
    return undefined
  if (isEditableTarget(event.target) || !isInPlayerRegion(event.target))
    return undefined
  if (event.key === ' ')
    return ownsSpace(event.target) ? undefined : { type: 'toggle' }
  if (/^[0-9]$/.test(event.key))
    return { type: 'seek-percent', percent: Number(event.key) * 10 }
  return SIMPLE[event.key]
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
