/**
 * Undoes one change of the shortcuts, leaving the later ones.
 *
 * @module domains/settings/components/shortcuts-panel/restore-keys
 */
import { PANEL_DEFAULT_KEYS, type PanelAction } from './rows'

export type Keys = Partial<Record<PanelAction, string>>

const full = (keys: Keys) => ({ ...PANEL_DEFAULT_KEYS, ...keys })

export const isSameKeys = (one: Keys, other: Keys): boolean =>
  Object.entries(full(one)).every(
    ([action, key]) => full(other)[action as PanelAction] === key
  )

/**
 * Gives back their key to the actions the change touched, unless one was
 * changed again or its old key now belongs to an action left alone.
 *
 * @returns The keys to store, or `undefined` when nothing can go back
 */
export const restoreKeys = (
  current: Keys,
  before: Keys,
  after: Keys
): Keys | undefined => {
  const now = full(current)
  const was = full(before)
  const left = full(after)
  const actions = Object.keys(was) as PanelAction[]
  let back = actions.filter(
    (action) => was[action] !== left[action] && now[action] === left[action]
  )
  const isTaken = (action: PanelAction) =>
    actions.some((other) => !back.includes(other) && now[other] === was[action])
  for (let count = -1; count !== back.length; ) {
    count = back.length
    back = back.filter((action) => !isTaken(action))
  }
  if (back.length === 0) return
  const next: Keys = { ...current }
  for (const action of back) {
    if (before[action] === undefined) delete next[action]
    else next[action] = before[action]
  }
  return next
}
