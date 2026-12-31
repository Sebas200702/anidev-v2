/**
 * Safe DOM synchronization for the header auth slot and player dock auth state.
 *
 * @module shared/utils/client-session/header
 * @remarks
 * Every node is built via `createElement` / `createElementNS` and `textContent`
 * (never `innerHTML`) so user-supplied strings (`name`, `email`, `avatar`)
 * cannot inject markup.
 */
import {
  accountMenuEntries,
  GUEST_NAME,
  GUEST_NOTE,
  guestAuthEntries,
  guestMenuEntries,
} from '@components/account-menu/entries'
import { accountMenuEnglish } from '@components/account-menu/messages.en'
import { readMessages } from '@shared/i18n/client'
import { labelOf } from '@shared/i18n/messages'
import { buildMenu } from './header-menu'
import { readLocalProfile } from './local-profile'
import { isRealUser } from './real-user'
import type { ClientShellUser } from './types'

const resolveReturnTo = (doc: Document, overridePath?: string): string => {
  if (overridePath) return overridePath
  const loc = doc.defaultView?.location ?? window.location
  return `${loc.pathname}${loc.search}`
}

const buildAccountMenu = (
  doc: Document,
  user: ClientShellUser,
  returnTo: string,
  userKey: string
): HTMLDetailsElement =>
  buildMenu(doc, {
    name: user.name,
    note: user.email,
    avatar: user.avatar,
    entries: accountMenuEntries(returnTo, user.canVerifyEmail),
    footerLinks: [],
    key: userKey,
    guest: false,
  })

const buildGuestMenu = (
  doc: Document,
  returnTo: string,
  key: string
): HTMLDetailsElement => {
  const local = readLocalProfile()
  const t = readMessages('account-menu', accountMenuEnglish)
  return buildMenu(doc, {
    name: local.name ?? labelOf(t, GUEST_NAME),
    note: labelOf(t, GUEST_NOTE),
    avatar: local.avatar,
    entries: guestMenuEntries(),
    footerLinks: guestAuthEntries(returnTo),
    key,
    guest: true,
  })
}

/**
 * Replaces the header `[data-auth-slot]` with either the signed-in account
 * menu or the visitor's local profile menu. An anonymous (guest) session is a
 * visitor here: no avatar, no profile menu, no sign out.
 */
export const syncHeaderAuth = (
  doc: Document,
  shellUser: ClientShellUser | null,
  returnToOverride?: string
): void => {
  const user = isRealUser(shellUser) ? shellUser : null
  const slot = doc.querySelector<HTMLElement>('[data-auth-slot]')
  if (!slot) return
  const returnTo = resolveReturnTo(doc, returnToOverride)
  const existingMenu = slot.querySelector<HTMLDetailsElement>(
    'details[data-account-menu]'
  )

  if (user) {
    const userKey = JSON.stringify([
      user.id,
      user.name,
      user.email,
      user.avatar,
      user.canVerifyEmail,
      returnTo,
    ])
    if (existingMenu?.dataset.accountUserKey === userKey) return
    const wasOpen = Boolean(existingMenu?.open)
    const menu = buildAccountMenu(doc, user, returnTo, userKey)
    menu.open = wasOpen
    slot.replaceChildren(menu)
    return
  }

  // Visitor: the local profile menu, with Sign in at its bottom.
  const local = readLocalProfile()
  const guestKey = JSON.stringify(['guest', local.name, local.avatar, returnTo])
  if (existingMenu?.dataset.accountUserKey === guestKey) return
  const wasOpen = Boolean(existingMenu?.open)
  const menu = buildGuestMenu(doc, returnTo, guestKey)
  menu.open = wasOpen
  slot.replaceChildren(menu)
}

/** Syncs `[data-player-dock]`'s `data-signed-in` attribute with auth state. */
export const syncPlayerDock = (doc: Document, isSignedIn: boolean): void => {
  const dock = doc.querySelector<HTMLElement>('[data-player-dock]')
  if (!dock) return
  dock.dataset.signedIn = isSignedIn ? 'true' : 'false'
}
