/**
 * Reads and changes the list of the viewer from a TV page.
 *
 * @module domains/tv/components/tv-list-control/script
 * @remarks
 * The requests, the notices and their "Undo" are the ones of the site; only
 * the buttons are of the TV.
 */
import { removeEntry, saveStatus } from '@user/components/add-to-list/actions'
import { readDefaultListStatus } from '@user/components/add-to-list/helpers'
import { fetchUserLists } from '@user/components/add-to-list/hydrate'
import { onListStatus } from '@user/components/add-to-list/list-events'
import type { UserListStatus } from '@user/schemas/user-list-schema'
import { loadClientShell } from '@utils/client-session'

/** `null` when the list could not be read: nothing is offered then. */
const readStatus = async (
  malId: number
): Promise<UserListStatus | null | undefined> => {
  const shell = await loadClientShell().catch(() => null)
  if (!shell?.user) return undefined
  const lists = await fetchUserLists()
  if (!lists) return null
  return lists.find(({ animeId }) => animeId === malId)?.status
}

const bind = (root: HTMLElement): (() => void) | undefined => {
  const malId = Number(root.dataset.tvList)
  const add = root.querySelector<HTMLButtonElement>('[data-tv-list-add]')
  const options = root.querySelector<HTMLElement>('[data-tv-list-options]')
  if (!add || !options || !Number.isInteger(malId)) return undefined
  let current: UserListStatus | undefined

  const draw = (status: UserListStatus | undefined) => {
    const hadFocus = root.contains(document.activeElement)
    current = status
    add.hidden = status !== undefined
    options.hidden = status === undefined
    let chosen: HTMLElement = add
    for (const option of options.querySelectorAll<HTMLElement>(
      '[data-tv-list-status]'
    )) {
      const isChosen = option.dataset.tvListStatus === status
      option.setAttribute('aria-checked', String(isChosen))
      if (isChosen) chosen = option
    }
    // The button pressed may be gone: the focus follows what replaced it.
    if (hadFocus) chosen.focus({ preventScroll: true })
  }

  // One at a time and none lost: a remote presses faster than the network.
  let pending: Promise<unknown> = Promise.resolve()
  const run = (change: () => Promise<unknown>) => {
    pending = pending.then(change, change)
  }

  const onClick = ({ target }: Event) => {
    const button = (target as Element).closest<HTMLElement>('button')
    if (!button) return
    const status =
      button === add ? readDefaultListStatus() : button.dataset.tvListStatus
    run(() =>
      status
        ? saveStatus(malId, status as UserListStatus, current)
        : removeEntry(malId, current)
    )
  }

  root.addEventListener('click', onClick)
  const stop = onListStatus(malId, draw)
  void readStatus(malId).then((status) => {
    if (status !== null) draw(status)
  })
  return () => {
    stop()
    root.removeEventListener('click', onClick)
  }
}

/** @returns A disposer */
export const bindTvList = (): (() => void) => {
  const stops = [
    ...document.querySelectorAll<HTMLElement>('[data-tv-list]'),
  ].map(bind)
  return () => {
    for (const stop of stops) stop?.()
  }
}
